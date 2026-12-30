import { Loader2 } from 'lucide-react';

interface SpinnerProps {
  size?: number;
  className?: string;
}

export function Spinner({ size = 24, className = '' }: SpinnerProps) {
  return <Loader2 size={size} className={`animate-spin text-navy-400 ${className}`} />;
}

interface FullPageLoaderProps {
  message?: string;
}

export function FullPageLoader({ message }: FullPageLoaderProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-navy-50 dark:bg-navy-950">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-800 to-navy-950 shadow-lg">
        <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
      </div>
      {message && <p className="text-sm text-navy-500 dark:text-navy-400">{message}</p>}
    </div>
  );
}
