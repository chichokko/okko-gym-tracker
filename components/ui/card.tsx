import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-[var(--surface)] text-[var(--text-primary)] rounded-xl border border-[var(--border)] p-4 transition-colors duration-150 ${
      onClick ? 'cursor-pointer hover:border-[var(--border-strong)]' : ''
    } ${className || ''}`}
  >
    {children}
  </div>
);