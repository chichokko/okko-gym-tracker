import React from 'react';
import { ResponsiveContainer } from 'recharts';
import { ErrorBoundary } from '../../ui/ErrorBoundary';

interface SafeChartProps {
  children: React.ReactElement;
  height?: number | string;
}

export const SafeChart: React.FC<SafeChartProps> = ({ children, height = 300 }) => {
  return (
    <ErrorBoundary name="Gráfico de progreso">
      <div className="w-full min-h-[280px]" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={250}>
          {children}
        </ResponsiveContainer>
      </div>
    </ErrorBoundary>
  );
};
