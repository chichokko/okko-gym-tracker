import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circle' | 'rectangle';
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'text',
  width,
  height,
}) => {
  const baseClasses = 'animate-pulse bg-[var(--surface-subtle)]';

  const variantClasses = {
    text: 'rounded h-4',
    circle: 'rounded-full',
    rectangle: 'rounded-lg',
  };

  const style: React.CSSProperties = {
    width: width || (variant === 'circle' ? 40 : '100%'),
    height: height || (variant === 'circle' ? 40 : variant === 'text' ? 16 : 100),
  };

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${className || ''}`}
      style={style}
    />
  );
};

export const SkeletonCard: React.FC = () => (
  <div className="p-4 space-y-3 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
    <div className="flex items-center gap-3">
      <Skeleton variant="circle" width={40} height={40} />
      <div className="flex-1 space-y-2">
        <Skeleton width="60%" height={14} />
        <Skeleton width="40%" height={12} />
      </div>
    </div>
    <Skeleton height={52} variant="rectangle" />
  </div>
);

export const SkeletonTableRow: React.FC<{ columns?: number }> = ({ columns = 4 }) => (
  <tr className="animate-pulse border-b border-[var(--border)]">
    {Array.from({ length: columns }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <Skeleton height={16} width={i === 0 ? '70%' : '50%'} />
      </td>
    ))}
  </tr>
);
