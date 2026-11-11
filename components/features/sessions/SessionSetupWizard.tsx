import React, { useState, useEffect } from 'react';
import { Card, Button, IconButton, EmptyState, LoadingSpinner, Modal, Badge } from '../../ui';
import { Plus, Check, ArrowLeft, Users, History, Dumbbell, Eye, Calendar } from 'lucide-react';
import { useGymData } from '../../../context/GymContext';
import * as DataService from '../../../services/dataService';
import type { RecentSession } from '../../../services/dataService';
import { Routine } from '../../../types';

interface SessionSetupWizardProps {
    isLoading: boolean;
    onBack: () => void;
    onStart: (studentId: string, routineId: string, previousSession?: RecentSession) => void;
}

const formatSessionDate = (date: Date) =>
    new Intl.DateTimeFormat('es-CL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(new Date(date));

const SessionSetupWizard: React.FC<SessionSetupWizardProps> = ({
    isLoading,
    onBack,
    onStart,
}) => {
    const { students } = useGymData();
    const [studentId, setStudentId] = useState('');
    const [routineId, setRoutineId] = useState('');
    const [sourceTab, setSourceTab] = useState<'PLAN' | 'HISTORY'>('PLAN');
    const [planRoutines, setPlanRoutines] = useState<Routine[]>([]);
    const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);
    const [loadingRoutines, setLoadingRoutines] = useState(false);
    const [loadingSessions, setLoadingSessions] = useState(false);
    const [selectedSession, setSelectedSession] = useState<RecentSession | null>(null);
    const [previewSession, setPreviewSession] = useState<RecentSession | null>(null);

    useEffect(() => {
        setRoutineId('');
        setSelectedSession(null);
        setPreviewSession(null);
        setSourceTab('PLAN');

        if (!studentId) {
            setPlanRoutines([]);
            setRecentSessions([]);
            return;
        }

        let cancelled = false;
        setLoadingRoutines(true);
        setLoadingSessions(true);

        DataService.getActivePlanificacionRoutines(studentId)
            .then(routines => {
                if (!cancelled) setPlanRoutines(routines);
            })
            .catch(() => {
                if (!cancelled) setPlanRoutines([]);
            })
            .finally(() => {
                if (!cancelled) setLoadingRoutines(false);
            });

        DataService.getRecentCompletedSessions(studentId)
            .then(sessions => {
                if (!cancelled) setRecentSessions(sessions);
            })
            .catch(() => {
                if (!cancelled) setRecentSessions([]);
            })
            .finally(() => {
                if (!cancelled) setLoadingSessions(false);
            });

        return () => {
            cancelled = true;
        };
    }, [studentId]);

    const handleStart = () => {
        if (!studentId) return;

        if (sourceTab === 'HISTORY') {
            if (selectedSession) {
                onStart(studentId, '', selectedSession);
            }
            return;
        }

        onStart(studentId, routineId);
    };

    const canStart = !!studentId && (sourceTab === 'PLAN' || !!selectedSession);

    const selectRecentSession = (session: RecentSession) => {
        setSelectedSession(session);
        setRoutineId('');
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-bottom-5 pb-20">
            <div className="flex items-center gap-2 mb-6">
                <IconButton onClick={onBack}><ArrowLeft /></IconButton>
                <h2 className="text-2xl font-bold">Nuevo Entrenamiento</h2>
            </div>

            <Card className="space-y-4">
                {/* Step 1: Select Student */}
                <div>
                    <label className="text-sm font-bold text-slate-500 uppercase">1. Alumno</label>
                    {students.length === 0 ? (
                        <EmptyState icon={Users} message="No hay alumnos registrados." />
                    ) : (
                        <div className="grid grid-cols-1 gap-2 mt-2 max-h-60 overflow-y-auto">
                            {students.map(s => (
                                <div
                                    key={s.id}
                                    onClick={() => setStudentId(s.id)}
                                    className={`p-3 rounded-lg border cursor-pointer flex items-center gap-3 transition-colors ${studentId === s.id
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                            : 'border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
                                        {s.name[0]}
                                    </div>
                                    <span className="font-medium">{s.name}</span>
                                    {studentId === s.id && <Check size={16} className="ml-auto text-blue-500" />}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Step 2: Select session source */}
                {studentId && (
                    <div className="animate-in fade-in space-y-3">
                        <label className="text-sm font-bold text-slate-500 uppercase">2. Base del entrenamiento</label>

                        <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                            <button
                                type="button"
                                onClick={() => setSourceTab('PLAN')}
                                className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-md transition-colors ${sourceTab === 'PLAN'
                                        ? 'bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                    }`}
                            >
                                <Dumbbell size={14} /> Planificación Activa
                            </button>
                            <button
                                type="button"
                                onClick={() => setSourceTab('HISTORY')}
                                className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold rounded-md transition-colors ${sourceTab === 'HISTORY'
                                        ? 'bg-white dark:bg-slate-700 shadow text-blue-600 dark:text-blue-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                    }`}
                            >
                                <History size={14} /> Últimas Sesiones
                            </button>
                        </div>

                        {sourceTab === 'PLAN' ? (
                            loadingRoutines ? (
                                <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                            ) : (
                                <div className="grid grid-cols-1 gap-2">
                                    <div
                                        onClick={() => {
                                            setRoutineId('');
                                            setSelectedSession(null);
                                        }}
                                        className={`p-3 rounded-lg border cursor-pointer flex items-center gap-3 ${routineId === ''
                                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                                : 'border-gray-200 dark:border-slate-700'
                                            }`}
                                    >
                                        <Plus size={18} /> Rutina Libre
                                    </div>
                                    {planRoutines.length === 0 ? (
                                        <p className="text-sm text-slate-400 text-center py-2">
                                            No hay planificación activa con rutinas.
                                        </p>
                                    ) : (
                                        planRoutines.map(r => (
                                            <div
                                                key={r.id}
                                                onClick={() => {
                                                    setRoutineId(r.id);
                                                    setSelectedSession(null);
                                                }}
                                                className={`p-3 rounded-lg border cursor-pointer ${routineId === r.id
                                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                                        : 'border-gray-200 dark:border-slate-700'
                                                    }`}
                                            >
                                                <div className="font-medium">{r.name}</div>
                                                <div className="text-xs text-slate-500">{r.exercises.length} ejercicios</div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )
                        ) : (
                            loadingSessions ? (
                                <div className="flex justify-center py-4"><LoadingSpinner size="sm" /></div>
                            ) : recentSessions.length === 0 ? (
                                <EmptyState
                                    icon={History}
                                    message="No hay sesiones finalizadas para este alumno."
                                />
                            ) : (
                                <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-1">
                                    {recentSessions.map(session => (
                                        <div
                                            key={session.id}
                                            onClick={() => selectRecentSession(session)}
                                            className={`p-3 rounded-lg border cursor-pointer flex items-center gap-3 transition-colors ${selectedSession?.id === session.id
                                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                                    : 'border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800'
                                                }`}
                                        >
                                            <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-300 flex-shrink-0">
                                                <Calendar size={16} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-medium text-sm">{formatSessionDate(session.date)}</div>
                                                <div className="text-xs text-slate-500">
                                                    {session.exerciseCount} ejercicios · {session.totalSets} series · {session.totalVolume.toLocaleString('es-CL')} kg
                                                </div>
                                                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                                    {session.exercises.map(ex => ex.exercise.name).join(' · ')}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                title="Vista previa"
                                                aria-label="Vista previa de la sesión"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    setPreviewSession(session);
                                                }}
                                                className="p-2 rounded-lg text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors flex-shrink-0"
                                            >
                                                <Eye size={16} />
                                            </button>
                                            {selectedSession?.id === session.id && (
                                                <Check size={16} className="text-blue-500 flex-shrink-0" />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )
                        )}
                    </div>
                )}

                {sourceTab === 'HISTORY' && selectedSession && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                        Se precargarán {selectedSession.exerciseCount} ejercicios en el mismo orden, con {selectedSession.totalSets} series vacías.
                    </p>
                )}

                <Button fullWidth disabled={!canStart || isLoading} onClick={handleStart}>
                    {isLoading ? (
                        <><LoadingSpinner size="sm" /> Creando...</>
                    ) : sourceTab === 'HISTORY' ? (
                        'Comenzar desde esta sesión'
                    ) : (
                        'Comenzar Sesión'
                    )}
                </Button>
            </Card>

            <Modal
                isOpen={!!previewSession}
                onClose={() => setPreviewSession(null)}
                title={previewSession ? `Sesión del ${formatSessionDate(previewSession.date)}` : 'Vista previa'}
                size="lg"
            >
                {previewSession && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-3">
                            <Card className="text-center p-3">
                                <div className="text-2xl font-bold text-blue-500">{previewSession.exerciseCount}</div>
                                <div className="text-xs text-slate-500">Ejercicios</div>
                            </Card>
                            <Card className="text-center p-3">
                                <div className="text-2xl font-bold text-green-500">{previewSession.totalSets}</div>
                                <div className="text-xs text-slate-500">Series</div>
                            </Card>
                            <Card className="text-center p-3">
                                <div className="text-2xl font-bold text-orange-500">{previewSession.totalVolume.toLocaleString('es-CL')}</div>
                                <div className="text-xs text-slate-500">Kg Totales</div>
                            </Card>
                        </div>

                        <div className="space-y-3">
                            <h4 className="font-bold text-sm text-slate-500 uppercase">Detalle por ejercicio</h4>
                            {previewSession.exercises.map((exercise, idx) => (
                                <Card key={`${exercise.id}-${idx}`} className="p-3">
                                    <div className="flex items-center justify-between mb-2 gap-3">
                                        <span className="font-bold">{exercise.exercise.name}</span>
                                        <Badge color="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                            {exercise.sets.length} series
                                        </Badge>
                                    </div>
                                    {exercise.sets.length === 0 ? (
                                        <p className="text-xs text-slate-400">Sin series registradas.</p>
                                    ) : (
                                        <>
                                            <div className="grid grid-cols-3 gap-2 text-xs text-slate-500 font-medium mb-1">
                                                <span>Serie</span>
                                                <span>Peso × Reps</span>
                                                <span>RPE</span>
                                            </div>
                                            {exercise.sets.map((set, setIdx) => (
                                                <div key={set.id} className="grid grid-cols-3 gap-2 text-sm py-1 border-t border-gray-100 dark:border-slate-800">
                                                    <span className="text-slate-400">{setIdx + 1}</span>
                                                    <span className="font-mono font-medium">{set.weight}kg × {set.reps}</span>
                                                    <span className="text-slate-500">@{set.rpe}</span>
                                                </div>
                                            ))}
                                        </>
                                    )}
                                </Card>
                            ))}
                        </div>

                        <Button
                            fullWidth
                            onClick={() => {
                                selectRecentSession(previewSession);
                                setSourceTab('HISTORY');
                                setPreviewSession(null);
                            }}
                        >
                            <Check size={18} /> Usar esta sesión
                        </Button>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default SessionSetupWizard;
