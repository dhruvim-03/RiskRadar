import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { Button, Card, CardContent } from './ui';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('RiskRadar ErrorBoundary caught an error:', error, info);
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/dashboard');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-text flex items-center justify-center p-4">
          <Card variant="elevated" className="max-w-md w-full animate-scale-in">
            <CardContent className="p-6 sm:p-8 text-center space-y-5">
              <div className="w-12 h-12 rounded-full bg-risk-critical-bg border border-risk-critical-border text-risk-critical flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </div>

              <div className="space-y-2">
                <h1 className="text-xl font-bold tracking-tight text-text">
                  Something went wrong
                </h1>
                <p className="text-sm text-muted leading-relaxed">
                  RiskRadar hit an unexpected client error. Reloading the page usually resolves transient UI issues.
                </p>
                {import.meta.env.DEV && this.state.errorMessage && (
                  <p className="text-xs font-mono text-risk-critical bg-risk-critical-bg border border-risk-critical-border rounded-md p-2.5 text-left break-words">
                    {this.state.errorMessage}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                <Button
                  variant="primary"
                  fullWidth
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                  onClick={this.handleReload}
                >
                  Reload Application
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  leftIcon={<Home className="w-4 h-4" />}
                  onClick={this.handleResetHome}
                >
                  Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
