import { Component, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: unknown) {
    console.error('App error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-navy-50 px-4 dark:bg-navy-950">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertTriangle size={32} className="text-red-500 dark:text-red-400" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-navy-900 dark:text-white">
            Something went wrong
          </h1>
          <p className="mt-2 text-center text-sm text-navy-500 dark:text-navy-400">
            An unexpected error occurred. Please reload the page to continue.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary mt-6"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
