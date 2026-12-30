import React, { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// ---------- Ripple Loader ----------

interface RippleLoaderProps {
  size?: number;
  className?: string;
}

export const RippleLoader: React.FC<RippleLoaderProps> = ({ size = 48, className }) => {
  const dotSize = Math.max(6, Math.round(size / 6));

  return (
    <div
      className={`flex items-center justify-center ${className || ''}`}
      style={{ gap: dotSize / 2 }}
      role="status"
      aria-label="Cargando"
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="block rounded-full bg-[var(--accent)] animate-pulse"
          style={{
            width: dotSize,
            height: dotSize,
            animationDelay: `${i * 140}ms`,
            animationDuration: '900ms',
          }}
        />
      ))}
    </div>
  );
};

// ---------- Typewriter Text (single lightweight reveal) ----------

interface TypewriterTextProps {
  text: string;
  speed?: number;
  className?: string;
  onComplete?: () => void;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({ text, className, onComplete }) => {
  return (
    <motion.span
      className={`inline-block ${className || ''}`}
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={onComplete}
    >
      {text}
    </motion.span>
  );
};

// ---------- Confirm Dialog ----------

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
}) => {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, handleKeyDown]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            className="absolute inset-0 bg-slate-900/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
          />
          <motion.div
            className="relative w-full max-w-sm bg-[var(--surface)] rounded-xl shadow-2xl shadow-black/20 border border-[var(--border)] overflow-hidden will-change-transform"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="p-5">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{title}</h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">{message}</p>
            </div>
            <div className="flex gap-2.5 px-5 pb-5 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  variant === 'danger'
                    ? 'bg-[var(--danger)] text-white hover:brightness-95'
                    : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// ---------- Clip Wipe Overlay (GPU transform wipe) ----------

interface ClipWipeOverlayProps {
  onComplete?: () => void;
  direction?: 'left' | 'right' | 'up' | 'down';
  duration?: number;
}

export const ClipWipeOverlay: React.FC<ClipWipeOverlayProps> = ({
  onComplete,
  direction = 'right',
  duration = 0.38,
}) => {
  const isHorizontal = direction === 'left' || direction === 'right';
  const originClass =
    direction === 'right'
      ? 'origin-left'
      : direction === 'left'
        ? 'origin-right'
        : direction === 'down'
          ? 'origin-top'
          : 'origin-bottom';

  return (
    <motion.div
      className={`fixed inset-0 z-[100] bg-[var(--accent)] pointer-events-none will-change-transform ${originClass}`}
      initial={isHorizontal ? { scaleX: 1 } : { scaleY: 1 }}
      animate={isHorizontal ? { scaleX: 0 } : { scaleY: 0 }}
      transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={onComplete}
    />
  );
};

// ---------- Pixels Overlay (lightweight GPU sweep transition) ----------

interface PixelsOverlayProps {
  onComplete?: () => void;
  duration?: number;
  size?: number;
  noise?: number;
}

export const PixelsOverlay: React.FC<PixelsOverlayProps> = ({
  onComplete,
  duration = 0.28,
}) => {
  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
      <motion.div
        className="absolute inset-0 bg-slate-950/15"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.div
        className="absolute inset-y-0 left-0 w-full bg-gradient-to-r from-transparent via-blue-500/20 to-transparent will-change-transform"
        initial={{ x: '-100%' }}
        animate={{ x: '100%' }}
        transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={onComplete}
      />
    </div>
  );
};
