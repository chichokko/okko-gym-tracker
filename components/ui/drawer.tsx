import React, { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { IconButton } from './icon-button';

interface DrawerProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
    isOpen,
    onClose,
    title,
    children
}) => {
    const handleEscape = useCallback((e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
    }, [onClose]);

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, handleEscape]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-end">
                    <motion.div
                        className="absolute inset-0 bg-slate-900/60"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        onClick={onClose}
                    />
                    <motion.div
                        className="relative w-full sm:max-w-xl bg-[var(--surface)] rounded-t-2xl shadow-2xl shadow-black/25 border border-b-0 border-[var(--border)] flex flex-col will-change-transform"
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <div className="flex justify-center pt-3 pb-1">
                            <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
                        </div>
                        {title && (
                            <div className="flex items-center justify-between px-5 pb-3 border-b border-[var(--border)]">
                                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">{title}</h2>
                                <IconButton onClick={onClose} aria-label="Cerrar">
                                    <X size={18} />
                                </IconButton>
                            </div>
                        )}
                        <div className="px-5 pt-4 pb-6 max-h-[76vh] overflow-y-auto no-scrollbar">
                            {children}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
