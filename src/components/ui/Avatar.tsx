import { User } from 'lucide-react';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: number;
  className?: string;
}

export function Avatar({ src, name, size = 48, className = '' }: AvatarProps) {
  const initials = name
    ?.split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={name ?? 'Avatar'}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-navy-200 to-navy-300 text-navy-700 dark:from-navy-700 dark:to-navy-800 dark:text-navy-100 ${className}`}
    >
      {initials ? (
        <span className="font-semibold" style={{ fontSize: size * 0.35 }}>
          {initials}
        </span>
      ) : (
        <User size={size * 0.5} />
      )}
    </div>
  );
}
