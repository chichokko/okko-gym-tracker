import React, { useState, useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { GymProvider } from './context/GymContext';
import { SessionProvider, useSession } from './context/SessionContext';
import Layout from './components/Layout';
import Login from './components/features/auth/Login';
import CoachSessionLogger from './components/CoachSessionLogger';
import StudentDashboard from './components/features/students/StudentDashboard';
import CoachProgressView from './components/features/students/CoachProgressView';
import CoachHome from './components/features/home/CoachHome';
import StudentHome from './components/features/home/StudentHome';
import AlumnosWithHistory from './components/features/students/AlumnosWithHistory';
// Legacy: Routines removed from frontend access
import ExerciseManager from './components/features/routines/ExerciseManager';
import SessionHistory from './components/features/sessions/SessionHistory';
import SettingsView from './components/features/settings/SettingsView';
import PlanificacionManager from './components/features/planning/PlanificacionManager';
import UpdatePassword from './components/features/auth/UpdatePassword';
import { Toaster } from './components/ui';
import { ClipWipeOverlay } from './components/ui/animations';
import { AppConfig, User, UserRole } from './types';
import { signOut } from './services/authService';
import { supabase } from './lib/supabaseClient';
import { applyAccentTheme, getSavedAccentConfig, persistAccentConfig } from './utils/theme';
import { Loader2 } from 'lucide-react';

// Inner component to handle routing logic
const AppContent: React.FC = () => {
  const { session } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [showClipWipe, setShowClipWipe] = useState(false);
  const [accentConfig, setAccentConfig] = useState<Pick<AppConfig, 'accentPreset' | 'accentHex'>>(() =>
    getSavedAccentConfig()
  );
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('okko-theme');
    return saved ? JSON.parse(saved) : false;
  });
  const navigate = useNavigate();

  // Init Dark Mode + Dynamic Accent Theme
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('okko-theme', JSON.stringify(isDarkMode));
    applyAccentTheme(accentConfig, isDarkMode);
  }, [isDarkMode, accentConfig]);

  // Listen for live accent updates emitted from AppConfiguration
  useEffect(() => {
    const handleAccentUpdate = (event: Event) => {
      const custom = event as CustomEvent<Pick<AppConfig, 'accentPreset' | 'accentHex'>>;
      if (custom.detail) {
        setAccentConfig(custom.detail);
        persistAccentConfig(custom.detail);
      }
    };
    window.addEventListener('okko-accent-updated', handleAccentUpdate);
    return () => window.removeEventListener('okko-accent-updated', handleAccentUpdate);
  }, []);

  // Fetch user profile when session changes
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!session?.user) {
        setUser(null);
        setLoadingProfile(false);
        return;
      }

      try {
        const { data: profileData, error } = await supabase
          .from('persona')
          .select('*')
          .eq('user_id', session.user.id)
          .single();

        if (error || !profileData) {
          console.error("Profile fetch error:", error);
          setUser(null);
        } else {
          const defaultConfig: AppConfig = { unit: 'kg', smallBrickWeight: 5, largeBrickWeight: 7.5 };
          let appConfig: AppConfig = defaultConfig;
          if (profileData.configuracion) {
            try {
              const parsed = typeof profileData.configuracion === 'string'
                ? JSON.parse(profileData.configuracion)
                : profileData.configuracion;
              appConfig = { ...defaultConfig, ...parsed };
            } catch (e) {
              console.warn("Could not parse user config", e);
            }
          }

          const role = profileData.rol === 'coach' ? UserRole.COACH : UserRole.STUDENT;

          // Resolve accent: coach uses own config; student inherits linked coach's accent when available
          let resolvedAccent: Pick<AppConfig, 'accentPreset' | 'accentHex'> = {
            accentPreset: appConfig.accentPreset,
            accentHex: appConfig.accentHex,
          };

          if (role === UserRole.STUDENT && !resolvedAccent.accentPreset && !resolvedAccent.accentHex) {
            try {
              let coachId: string | null = profileData.cod_coach || null;
              if (!coachId) {
                const { data: link } = await supabase
                  .from('coach_alumno')
                  .select('id_coach')
                  .eq('id_alumno', profileData.id)
                  .eq('activo', true)
                  .limit(1)
                  .maybeSingle();
                coachId = link?.id_coach || null;
              }
              if (coachId) {
                const { data: coachData } = await supabase
                  .from('persona')
                  .select('configuracion')
                  .eq('id', coachId)
                  .maybeSingle();
                if (coachData?.configuracion) {
                  const coachParsed = typeof coachData.configuracion === 'string'
                    ? JSON.parse(coachData.configuracion)
                    : coachData.configuracion;
                  resolvedAccent = {
                    accentPreset: coachParsed.accentPreset,
                    accentHex: coachParsed.accentHex,
                  };
                }
              }
            } catch {
              // Fall back cleanly to default accent
            }
          }

          if (resolvedAccent.accentPreset || resolvedAccent.accentHex) {
            setAccentConfig(resolvedAccent);
            persistAccentConfig(resolvedAccent);
          }

          setUser({
            id: profileData.id,
            name: `${profileData.nombre} ${profileData.apellido}`,
            firstName: profileData.nombre,
            lastName: profileData.apellido,
            email: profileData.email,
            role,
            avatarUrl: profileData.avatar_url || undefined,
            config: appConfig,
            coachCode: profileData.cod_coach || undefined
          });
        }
      } catch (error) {
        console.error("Error fetching user profile:", error);
        setUser(null);
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchUserProfile();
  }, [session]);

  // Handle PASSWORD_RECOVERY event
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        navigate('/update-password');
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const handleLogout = async () => {
    await signOut();
    setUser(null);
    navigate('/');
  };

  // Loading profile after session is established
  if (session && loadingProfile) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] flex items-center justify-center">
        <Loader2 className="animate-spin text-[var(--accent)]" size={28} />
      </div>
    );
  }

  const handleLoginSuccess = (loggedInUser: User) => {
    setShowClipWipe(true);
    setUser(loggedInUser);
  };

  // Allow access to Login if not authenticated
  if (!session || !user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Authenticated Routes
  return (
    <>
      <GymProvider>
        <Routes>
          {/* Update Password - Accessible to any authenticated user */}
          <Route path="/update-password" element={<UpdatePassword />} />

          {/* Main App Routes - Wrapped in Layout */}
          <Route path="/*" element={
            <Layout user={user} onLogout={handleLogout} isDarkMode={isDarkMode} toggleTheme={toggleTheme}>
              <Routes>
                {user.role === UserRole.COACH ? (
                  <>
                    <Route path="/" element={<CoachHome user={user} />} />
                    <Route path="/logger" element={<CoachSessionLogger userConfig={user.config} />} />
                    <Route path="/alumnos" element={<AlumnosWithHistory user={user} />} />
                    <Route path="/ejercicios" element={<ExerciseManager />} />
                    <Route path="/progresos" element={<CoachProgressView user={user} />} />
                    <Route path="/mi-progreso" element={<Navigate to="/progresos" replace />} />
                    <Route path="/configuracion" element={<SettingsView user={user} />} />
                    <Route path="/planificacion" element={<PlanificacionManager user={user} />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </>
                ) : (
                  <>
                    <Route path="/" element={<StudentHome user={user} />} />
                    <Route path="/progreso" element={<StudentDashboard user={user} />} />
                    <Route path="/mi-progreso" element={<Navigate to="/progreso" replace />} />
                    <Route path="/historial" element={<SessionHistory studentId={user.id} />} />
                    <Route path="/configuracion" element={<SettingsView user={user} />} />
                    <Route path="/planificacion" element={<PlanificacionManager user={user} />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </>
                )}
              </Routes>
            </Layout>
          } />
        </Routes>
      </GymProvider>
      {showClipWipe && (
        <ClipWipeOverlay direction="right" duration={0.38} onComplete={() => setShowClipWipe(false)} />
      )}
    </>
  );
};

const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <Router>
        <SessionProvider>
          <AppContent />
        </SessionProvider>
      </Router>
      <Toaster />
    </MotionConfig>
  );
};

export default App;