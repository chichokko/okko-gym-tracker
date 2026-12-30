import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ActiveSession, generateId } from './features/sessions/types';
import { toast } from './ui';
import * as DataService from '../services/dataService';
import type { RecentSession } from '../services/dataService';
import SessionDashboard from './features/sessions/SessionDashboard';
import SessionSetupWizard from './features/sessions/SessionSetupWizard';
import SessionFocusView from './features/sessions/SessionFocusView';
import { useGymData } from '../context/GymContext';
import { useConfirm } from '../hooks/useConfirm';
import { ConfirmDialog } from './ui/animations';
import { useSessionStore } from '../store/useSessionStore';
import OneRMCalculator from './features/OneRMCalculator';
import { AppConfig } from '../types';

const VIEW_TRANSITION = {
    duration: 0.2,
    ease: [0.22, 1, 0.36, 1] as const,
};

interface CoachSessionLoggerProps {
    userConfig?: AppConfig;
}

const CoachSessionLogger: React.FC<CoachSessionLoggerProps> = ({ userConfig }) => {
    const { students, routines, exercises, isLoading: isGlobalLoading, loadProgress, refreshExercises } = useGymData();
    const sessionStore = useSessionStore();
    
    // Convert store object to array for UI
    const activeSessionsList = Object.values(sessionStore.activeSessions);

    const [viewMode, setViewMode] = useState<'DASHBOARD' | 'SETUP' | 'FOCUS'>('DASHBOARD');
    const [focusedStudentId, setFocusedStudentId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [highlightedSessionId, setHighlightedSessionId] = useState<string | null>(null);
    const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const location = useLocation();
    const navigate = useNavigate();
    const sessionConfirm = useConfirm();

    useEffect(() => {
        const state = location.state as { openSetup?: boolean; focusStudentId?: string } | null;
        if (!state) return;
        if (state.focusStudentId && sessionStore.activeSessions[state.focusStudentId]) {
            setFocusedStudentId(state.focusStudentId);
            setViewMode('FOCUS');
            navigate(location.pathname, { replace: true, state: null });
        } else if (state.openSetup) {
            setViewMode('SETUP');
            navigate(location.pathname, { replace: true, state: null });
        }
    }, [location.state, location.pathname, navigate, sessionStore.activeSessions]);

    useEffect(() => {
        return () => {
            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        };
    }, []);

    const handleStartSession = async (
        studentId: string,
        routineId: string,
        previousSession?: RecentSession
    ) => {
        try {
            // Refresh exercises in the background so starting a session has zero network delay
            void refreshExercises();

            const student = students.find(s => s.id === studentId);
            const routine = routines.find(r => r.id === routineId);
            
            if (!student) throw new Error("Student not found");
            if (sessionStore.activeSessions[studentId]) {
                toast.error("El alumno ya tiene una sesión activa.");
                return;
            }

            const previousSessionDate = previousSession
                ? new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(previousSession.date)
                : null;

            const initialExercises: import('../types').SessionExercise[] = routine
                ? routine.exercises.map(re => {
                    const baseEx = exercises.find(e => e.id === re.exerciseId);
                    if (!baseEx) return null;
                    return {
                        id: generateId(),
                        exercise: baseEx,
                        sets: Array.from({ length: re.sets }).map(() => ({
                            id: generateId(),
                            weight: 0,
                            reps: 0,
                            rpe: 0,
                            completedAt: new Date()
                        })),
                        notes: `Objetivo: ${re.sets} series x ${re.reps}`
                    };
                }).filter(Boolean) as import('../types').SessionExercise[]
                : previousSession
                    ? previousSession.exercises.map(se => ({
                        id: generateId(),
                        exercise: se.exercise,
                        sets: se.sets.map(() => ({
                            id: generateId(),
                            weight: 0,
                            reps: 0,
                            rpe: 0,
                            completedAt: new Date()
                        })),
                        notes: `Basado en la sesión del ${previousSessionDate}`
                    }))
                    : [];

            const newSession: ActiveSession = {
                internalId: generateId(),
                student,
                routineName: routine?.name
                    || (previousSessionDate ? `Sesión del ${previousSessionDate}` : 'Entrenamiento Libre'),
                startTime: new Date(),
                exercises: initialExercises,
                activeExerciseId: initialExercises[0]?.id || null,
                isDbPersisted: false
            };

            sessionStore.startSession(studentId, newSession);
            setHighlightedSessionId(newSession.internalId);
            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
            highlightTimerRef.current = setTimeout(() => {
                setHighlightedSessionId(null);
            }, 1400);

            setViewMode('DASHBOARD');
            toast.success(`Sesión iniciada para ${student.name}`);

        } catch (error) {
            toast.error('Error al crear sesión');
            console.error(error);
        }
    };

    const handleDiscardSession = async (sessionId: string) => {
        // We use sessionId as the internal identifier in Dashboard, but store is keyed by studentId
        const session = activeSessionsList.find(s => s.internalId === sessionId);
        if (!session) return;

        const ok = await sessionConfirm.confirm({ 
            message: `¿Cancelar el entrenamiento de ${session.student.name}? Se perderá todo el progreso local.`, 
            confirmLabel: 'Cancelar Entrenamiento', 
            variant: 'danger' 
        });
        
        if (!ok) return;

        sessionStore.cancelSession(session.student.id);
        toast.success(`Entrenamiento cancelado`);
    };

    const handleFinishSession = async (sessionId: string) => {
        const session = activeSessionsList.find(s => s.internalId === sessionId);
        if (!session) return;

        // If offline, queue straight into IndexedDB so the coach never loses the workout
        if (!navigator.onLine) {
            sessionStore.queueForSync(session);
            sessionStore.finishSession(session.student.id);
            toast.info(`Sin conexión: sesión de ${session.student.name} guardada localmente para sincronizar`);
            if (focusedStudentId === session.student.id) {
                setFocusedStudentId(null);
                setViewMode('DASHBOARD');
            }
            return;
        }

        setIsSaving(true);
        try {
            await DataService.saveSession({
                id: '',
                studentId: session.student.id,
                coachId: '',
                date: session.startTime,
                active: false,
                exercises: session.exercises
            });

            sessionStore.finishSession(session.student.id);
            toast.success(`Sesión de ${session.student.name} guardada exitosamente`);

            if (focusedStudentId === session.student.id) {
                setFocusedStudentId(null);
                setViewMode('DASHBOARD');
            }
        } catch (error) {
            console.error(error);
            sessionStore.queueForSync(session);
            sessionStore.finishSession(session.student.id);
            toast.warning(`No se pudo conectar. Sesión de ${session.student.name} guardada en cola offline.`);
            if (focusedStudentId === session.student.id) {
                setFocusedStudentId(null);
                setViewMode('DASHBOARD');
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleSelectSession = (sessionId: string) => {
        const session = activeSessionsList.find(s => s.internalId === sessionId);
        if (session) {
            setFocusedStudentId(session.student.id);
            setViewMode('FOCUS');
        }
    };

    const activeFocusSession = viewMode === 'FOCUS' && focusedStudentId
        ? sessionStore.activeSessions[focusedStudentId]
        : null;

    if (viewMode === 'FOCUS' && focusedStudentId && !activeFocusSession) {
        setViewMode('DASHBOARD');
        return null;
    }

    return (
        <>
            <AnimatePresence mode="wait" initial={false}>
                {viewMode === 'SETUP' ? (
                    <motion.div
                        key="setup"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={VIEW_TRANSITION}
                    >
                        <SessionSetupWizard
                            isLoading={isGlobalLoading}
                            onBack={() => setViewMode('DASHBOARD')}
                            onStart={handleStartSession}
                        />
                    </motion.div>
                ) : viewMode === 'FOCUS' && focusedStudentId && activeFocusSession ? (
                    <motion.div
                        key="focus"
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        transition={VIEW_TRANSITION}
                        className="h-full"
                    >
                        <SessionFocusView
                            session={activeFocusSession}
                            availableExercises={exercises}
                            isLoading={isSaving}
                            onBack={() => setViewMode('DASHBOARD')}
                            onFinishSession={() => handleFinishSession(activeFocusSession.internalId)}
                            onUpdateSession={(updater) => sessionStore.updateSession(focusedStudentId, updater)}
                        />
                    </motion.div>
                ) : (
                    <motion.div
                        key="dashboard"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={VIEW_TRANSITION}
                    >
                        <SessionDashboard
                            activeSessions={activeSessionsList}
                            isLoading={isGlobalLoading}
                            loadProgress={loadProgress}
                            highlightedSessionId={highlightedSessionId}
                            onStartNew={() => setViewMode('SETUP')}
                            onSelectSession={handleSelectSession}
                            onDiscardSession={handleDiscardSession}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
            <ConfirmDialog {...sessionConfirm.getDialogProps()} />
            <OneRMCalculator config={userConfig} />
        </>
    );
};

export default CoachSessionLogger;