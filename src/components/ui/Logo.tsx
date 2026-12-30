import { GraduationCap } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  variant?: 'light' | 'dark';
}

const sizeMap = {
  sm: { icon: 20, text: 'text-lg', container: 'gap-1.5' },
  md: { icon: 28, text: 'text-xl', container: 'gap-2' },
  lg: { icon: 36, text: 'text-2xl', container: 'gap-2.5' },
  xl: { icon: 48, text: 'text-3xl', container: 'gap-3' },
};

export function Logo({ size = 'md', showText = true, variant = 'dark' }: LogoProps) {
  const s = sizeMap[size];
  const textColor = variant === 'light' ? 'text-white' : 'text-navy-900 dark:text-white';
  const accentColor = 'text-gold-400';

  return (
    <div className={`flex items-center ${s.container}`}>
      <div className="relative flex items-center justify-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-navy-800 to-navy-950 shadow-md">
          <GraduationCap className={`h-6 w-6 ${accentColor}`} />
        </div>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-display font-extrabold tracking-tight ${s.text} ${textColor}`}>
            TUTOR<span className="text-gold-400">237</span>
          </span>
          <span className="text-[9px] font-semibold tracking-[0.15em] text-gold-500 dark:text-gold-400">
            FIND • LEARN • EXCEL
          </span>
        </div>
      )}
    </div>
  );
}
