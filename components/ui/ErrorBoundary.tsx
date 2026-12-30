// @ts-nocheck
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Card } from './card';
import { Button } from './button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  name?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    // @ts-ignore
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`Uncaught error in ${this.props.name || 'component'}:`, error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <Card className="p-6 bg-[var(--danger-soft)] border-[var(--danger)]/30">
          <h3 className="text-[var(--danger)] font-display font-bold text-base mb-1.5">
            Algo salió mal
          </h3>
          <p className="text-[var(--text-secondary)] text-sm mb-4">
            No se pudo cargar {this.props.name || 'este componente'}.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => this.setState({ hasError: false })}
          >
            Reintentar
          </Button>
        </Card>
      );
    }

    return this.props.children;
  }
}
