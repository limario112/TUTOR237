import { useEffect, useState } from 'react';
import { Logo } from '@/components/ui/Logo';
import { GraduationCap } from 'lucide-react';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 2200);
    const finishTimer = setTimeout(onFinish, 2800);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-950 to-navy-900 transition-opacity duration-600 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Decorative background pattern */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-gold-400/5 blur-3xl" />
        <div className="absolute -right-20 top-1/3 h-96 w-96 rounded-full bg-navy-600/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-64 w-64 rounded-full bg-gold-500/5 blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 animate-scale-in">
        <div className="relative">
          <div className="absolute inset-0 animate-ping rounded-3xl bg-gold-400/20" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-navy-700 to-navy-950 shadow-2xl">
            <GraduationCap className="h-12 w-12 text-gold-400" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">
            TUTOR<span className="text-gold-400">237</span>
          </h1>
          <p className="text-xs font-semibold tracking-[0.3em] text-gold-400/80">
            FIND • LEARN • EXCEL
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 text-navy-300">
          <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-400 [animation-delay:-0.3s]" />
          <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-400 [animation-delay:-0.15s]" />
          <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold-400" />
        </div>
      </div>

      <div className="absolute bottom-8 z-10 text-center">
        <p className="text-xs text-navy-400">Cameroon's Trusted Tutoring Marketplace</p>
      </div>
    </div>
  );
}
