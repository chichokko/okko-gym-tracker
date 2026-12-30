import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'md', className }) => {
    const sizeMap = {
        sm: 16,
        md: 24,
        lg: 32
    };

    return (
        <Loader2
            className={`animate-spin text-[var(--accent)] ${className || ''}`}
            size={sizeMap[size]}
        />
    );
};

interface LoadingOverlayProps {
    message?: string;
    progress?: number;
    variant?: 'circle' | 'bar' | 'spinner' | 'ripple';
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
    message,
    progress,
    variant = 'bar',
}) => {
    const hasProgress = typeof progress === 'number' && !Number.isNaN(progress);
    const clamped = hasProgress ? Math.max(0, Math.min(100, Math.round(progress!))) : 0;

    // Show circular progress ring with % whenever a real progress value is provided
    // (or when explicitly requested via variant="circle").
    const showCircle = (hasProgress && variant !== 'bar') || variant === 'circle';

    if (showCircle) {
        const size = 64;
        const stroke = 5;
        const radius = (size - stroke) / 2;
        const circumference = 2 * Math.PI * radius;
        const offset = hasProgress
            ? circumference - (clamped / 100) * circumference
            : circumference * 0.72;

        return (
            <div className="flex flex-col items-center justify-center py-12 px-4" role="status" aria-live="polite">
                <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
                    <svg
                        width={size}
                        height={size}
                        viewBox={`0 0 ${size} ${size}`}
                        className={hasProgress ? '' : 'animate-spin'}
                    >
                        <circle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            strokeWidth={stroke}
                            fill="none"
                            stroke="var(--surface-subtle)"
                        />
                        <circle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            strokeWidth={stroke}
                            fill="none"
                            stroke="var(--accent)"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            transform={`rotate(-90 ${size / 2} ${size / 2})`}
                            className={hasProgress ? 'transition-[stroke-dashoffset] duration-200 ease-out' : ''}
                        />
                    </svg>
                    {hasProgress && (
                        <span className="absolute font-mono tabular-nums text-xs font-bold text-[var(--text-primary)]">
                            {clamped}%
                        </span>
                    )}
                </div>
                {message && (
                    <p className="mt-4 text-sm font-medium text-[var(--text-secondary)] text-center">
                        {message}
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center py-12 px-4" role="status" aria-live="polite">
            <div className="w-full max-w-[240px] space-y-2.5">
                {message && (
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--text-secondary)] truncate">
                            {message}
                        </span>
                        {hasProgress && (
                            <span className="font-mono tabular-nums text-xs font-bold text-[var(--accent)] shrink-0">
                                {clamped}%
                            </span>
                        )}
                    </div>
                )}
                <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden relative">
                    {hasProgress ? (
                        <div
                            className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-200 ease-out"
                            style={{ width: `${clamped}%` }}
                        />
                    ) : (
                        <div className="h-full w-1/3 bg-[var(--accent)] rounded-full animate-progress-slide" />
                    )}
                </div>
            </div>
        </div>
    );
};
