import React, { useState } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { Card, Input, Button, LoadingSpinner, toast } from '../../ui';
import { useNavigate } from 'react-router-dom';
import { Lock, Save } from 'lucide-react';
import { Logo } from '../../layout/shared/Logo';

const UpdatePassword: React.FC = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      toast.success('Contraseña actualizada correctamente');
      navigate('/');
    } catch (error: any) {
      console.error('Error updating password:', error);
      toast.error(error.message || 'Error al actualizar contraseña');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] flex flex-col items-center justify-center p-4 transition-colors duration-200">
      <div className="w-full max-w-[420px]">
        <div className="text-center mb-8">
          <Logo variant="horizontal" className="w-40 mx-auto" />
        </div>
        <Card className="p-6 sm:p-7 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-11 h-11 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] rounded-xl flex items-center justify-center mx-auto">
              <Lock size={20} strokeWidth={1.9} />
            </div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              Establecer contraseña
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Ingresa tu nueva contraseña para completar el acceso.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Nueva contraseña"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <Input
              label="Confirmar contraseña"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
            />

            <div className="pt-2">
              <Button type="submit" fullWidth disabled={isLoading}>
                {isLoading ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <>
                    <Save size={17} /> Guardar contraseña
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default UpdatePassword;
