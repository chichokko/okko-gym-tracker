import React, { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Modal } from './modal';
import { Button } from './button';

interface PWAInstallButtonProps {
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onAction }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={async () => {
          await install();
          onAction?.();
        }}
        className="flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[var(--accent)] bg-[var(--accent-soft)] border border-[var(--accent-border)] hover:opacity-90 rounded-lg w-full transition-opacity whitespace-nowrap cursor-pointer min-h-[40px]"
      >
        <Download size={16} strokeWidth={2} />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[var(--text-secondary)] bg-[var(--surface-subtle)] border border-[var(--border)] hover:text-[var(--text-primary)] rounded-lg w-full transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
        >
          <Download size={16} strokeWidth={1.85} />
          <span>Instalar en iPhone</span>
        </button>

        <Modal
          isOpen={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Instalar OKKO en iOS"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Para usar OKKO como app y entrenar sin conexión desde tu pantalla de inicio:
            </p>
            <ol className="space-y-2.5 text-sm text-[var(--text-primary)]">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Toca el botón <strong className="inline-flex items-center gap-1"><Share size={13} /> Compartir</strong> en la barra de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Baja y selecciona <strong>Agregar a inicio</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Confirma pulsando <strong>Agregar</strong> en la esquina superior.
                </span>
              </li>
            </ol>
            <Button fullWidth variant="secondary" onClick={() => setShowIOSGuide(false)}>
              Entendido
            </Button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};
