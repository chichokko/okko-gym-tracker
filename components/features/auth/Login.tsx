import React, { useState } from 'react';
import { signInWithEmail, signUpWithEmail } from '../../../services/authService';
import { User } from '../../../types';
import { Input, Button, Card } from '../../ui';
import { AlertCircle, Loader2, MailCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Logo } from '../../layout/shared/Logo';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');

  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register State
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regCoachCode, setRegCoachCode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { user, error: authError } = await signInWithEmail(email, password);

    if (authError) {
      if (authError.toLowerCase().includes('email not confirmed') || authError.toLowerCase().includes('confirma')) {
        setShowConfirmation(true);
        setConfirmationEmail(email);
      } else {
        setError(authError);
      }
      setLoading(false);
    } else if (user) {
      onLoginSuccess(user);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword !== regConfirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    setError(null);

    const { user, error: authError } = await signUpWithEmail(
      regFirstName,
      regLastName,
      regEmail,
      regPassword,
      regCoachCode
    );

    if (authError) {
      setError(authError);
      setLoading(false);
    } else if (user) {
      setShowConfirmation(true);
      setConfirmationEmail(regEmail);
    }
  };

  if (showConfirmation) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] flex flex-col items-center justify-center p-4 transition-colors duration-200">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <Logo variant="horizontal" className="w-44 mx-auto" />
          </div>
          <Card className="p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center mx-auto">
              <MailCheck size={24} strokeWidth={1.75} />
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                Confirma tu correo
              </h1>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Hemos enviado un enlace de confirmación a{' '}
                <strong className="text-[var(--text-primary)] font-semibold">{confirmationEmail}</strong>.
                Revisa tu bandeja de entrada para activar tu cuenta.
              </p>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              ¿No lo recibiste? Revisa la carpeta de spam o intenta registrarte de nuevo.
            </p>
            <Button variant="secondary" fullWidth onClick={() => setShowConfirmation(false)}>
              Volver al inicio de sesión
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] flex flex-col items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-[420px]">
        <div className="text-center mb-8">
          <Logo variant="horizontal" className="w-44 mx-auto mb-5" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            {isLoginView ? 'Acceso a Gym Tracker' : 'Crear cuenta de alumno'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            {isLoginView
              ? 'Registra sesiones, cargas y progreso con precisión.'
              : 'Únete con tu correo y vincula el código de tu coach.'}
          </p>
        </div>

        {/* Mode segmented toggle */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] mb-4">
          <button
            type="button"
            onClick={() => { setIsLoginView(true); setError(null); }}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              isLoginView
                ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => { setIsLoginView(false); setError(null); }}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              !isLoginView
                ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Registrarse
          </button>
        </div>

        <Card className="p-6 sm:p-7 overflow-hidden">
          <AnimatePresence mode="wait">
            {isLoginView ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {error && (
                    <div className="p-3 bg-[var(--danger-soft)] border border-[var(--danger)]/25 rounded-lg flex items-start gap-2.5 text-[var(--danger)] text-sm">
                      <AlertCircle size={17} className="shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <Input
                    label="Correo electrónico"
                    type="email"
                    placeholder="ejemplo@okko.app"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                  <Input
                    label="Contraseña"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />

                  <div className="pt-2">
                    <Button type="submit" fullWidth disabled={loading}>
                      {loading ? <Loader2 size={18} className="animate-spin" /> : 'Entrar'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="register"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {error && (
                    <div className="p-3 bg-[var(--danger-soft)] border border-[var(--danger)]/25 rounded-lg flex items-start gap-2.5 text-[var(--danger)] text-sm">
                      <AlertCircle size={17} className="shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Nombre" value={regFirstName} onChange={e => setRegFirstName(e.target.value)} required />
                    <Input label="Apellido" value={regLastName} onChange={e => setRegLastName(e.target.value)} required />
                  </div>

                  <Input label="Correo electrónico" type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} required />

                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Contraseña" type="password" value={regPassword} onChange={e => setRegPassword(e.target.value)} required minLength={6} />
                    <Input label="Confirmar" type="password" value={regConfirmPassword} onChange={e => setRegConfirmPassword(e.target.value)} required minLength={6} />
                  </div>

                  <Input
                    label="Código de entrenador (opcional)"
                    value={regCoachCode}
                    onChange={e => setRegCoachCode(e.target.value)}
                    placeholder="COACH-XYZ"
                  />

                  <div className="pt-2">
                    <Button type="submit" fullWidth disabled={loading}>
                      {loading ? <Loader2 size={18} className="animate-spin" /> : 'Crear cuenta'}
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </div>
    </div>
  );
};

export default Login;