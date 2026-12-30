import { BadgeCheck, Clock, XCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { VerificationStatus, BookingStatus } from '@/lib/types';
import { useLang } from '@/contexts/LanguageContext';

export function VerificationBadge({ status, size = 'sm' }: { status: VerificationStatus; size?: 'sm' | 'md' }) {
  const { t } = useLang();
  const iconSize = size === 'sm' ? 14 : 16;

  if (status === 'approved') {
    return (
      <span className="badge badge-verified">
        <BadgeCheck size={iconSize} />
        {t('verifiedTutor')}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="badge bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
        <XCircle size={iconSize} />
        Rejected
      </span>
    );
  }
  return (
    <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
      <Clock size={iconSize} />
      {t('pendingVerification')}
    </span>
  );
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useLang();
  const config: Record<BookingStatus, { icon: typeof Clock; className: string }> = {
    pending: { icon: Clock, className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
    accepted: { icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
    rejected: { icon: XCircle, className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
    completed: { icon: BadgeCheck, className: 'bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-200' },
    cancelled: { icon: AlertCircle, className: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
  };

  const { icon: Icon, className } = config[status];
  return (
    <span className={`badge ${className}`}>
      <Icon size={14} />
      {t(status)}
    </span>
  );
}
