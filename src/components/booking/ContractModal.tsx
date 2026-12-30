import { useState, useEffect, useCallback } from 'react';
import { X, FileText, Check, Clock, User, PenLine, FileSignature, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import type { BookingWithDetails, Contract } from '@/lib/types';

interface ContractModalProps {
  booking: BookingWithDetails;
  onClose: () => void;
  onUpdated?: () => void;
}

const APP_FEE_PERCENT = 10;

export function ContractModal({ booking, onClose, onUpdated }: ContractModalProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isParent = profile?.id === booking.parent_id;
  const isTutor = profile?.id === booking.tutor_id;
  const isAdmin = profile?.role === 'admin';

  const sessionTotal = booking.hourly_rate * booking.duration_hours;
  const appFee = Math.round(sessionTotal * APP_FEE_PERCENT / 100);
  const tutorAmount = sessionTotal - appFee;
  const totalToPay = sessionTotal + appFee;

  const loadContract = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('contracts')
      .select('*')
      .eq('booking_id', booking.id)
      .maybeSingle();

    if (err) {
      setError(err.message);
    } else {
      setContract(data as Contract | null);
    }
    setLoading(false);
  }, [booking.id]);

  useEffect(() => {
    loadContract();
  }, [loadContract]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);

    const termsText = [
      t('contractIntro'),
      '',
      `1. ${t('contractClause1')}`,
      `2. ${t('contractClause2')}`,
      `3. ${t('contractClause3')}`,
      `4. ${t('contractClause4')}`,
      `5. ${t('contractClause5')}`,
      `6. ${t('contractClause6')}`,
      '',
      `${t('sessionDetails')}:`,
      `- ${t('subject')}: ${lang === 'fr' && booking.subject?.name_fr ? booking.subject.name_fr : booking.subject?.name}`,
      `- ${t('duration')}: ${booking.duration_hours}h`,
      `- ${t('sessionType')}: ${booking.teaching_method === 'home' ? t('methodHome') : t('methodOnline')}`,
      `- ${t('selectDate')}: ${booking.session_date}`,
      `- ${t('selectTime')}: ${booking.session_time}`,
      '',
      `${t('paymentBreakdown')}:`,
      `- ${t('tutorAmount')}: ${tutorAmount.toLocaleString()} ${t('fcfa')}`,
      `- ${t('serviceFee')}: ${appFee.toLocaleString()} ${t('fcfa')}`,
      `- ${t('totalToPay')}: ${totalToPay.toLocaleString()} ${t('fcfa')}`,
      '',
      `${t('partyParent')}: ${booking.parent?.full_name}`,
      `${t('partyTutor')}: ${booking.tutor?.full_name}`,
    ].join('\n');

    const { data, error: err } = await supabase
      .from('contracts')
      .insert({
        booking_id: booking.id,
        parent_id: booking.parent_id,
        tutor_id: booking.tutor_id,
        terms_text: termsText,
        hourly_rate: booking.hourly_rate,
        cancellation_rules: t('defaultCancellationRules'),
      })
      .select()
      .maybeSingle();

    if (err || !data) {
      setError(err?.message ?? t('error'));
      setGenerating(false);
      return;
    }

    setContract(data as Contract);
    setSuccess(t('contractCreated'));
    setTimeout(() => setSuccess(null), 2000);
    setGenerating(false);
    onUpdated?.();
  };

  const handleSign = async () => {
    if (!contract || !profile) return;
    setSigning(true);
    setError(null);

    const updates: Partial<Contract> = {};
    if (isParent) {
      updates.parent_signed = true;
      updates.parent_signed_at = new Date().toISOString();
    } else if (isTutor) {
      updates.tutor_signed = true;
      updates.tutor_signed_at = new Date().toISOString();
    }

    const { data, error: err } = await supabase
      .from('contracts')
      .update(updates)
      .eq('id', contract.id)
      .select()
      .maybeSingle();

    if (err || !data) {
      setError(err?.message ?? t('error'));
      setSigning(false);
      return;
    }

    setContract(data as Contract);
    setSuccess(t('contractSigned'));
    setTimeout(() => setSuccess(null), 2000);
    setSigning(false);
    onUpdated?.();
  };

  const mySigned = isParent ? contract?.parent_signed : contract?.tutor_signed;
  const otherSigned = isParent ? contract?.tutor_signed : contract?.parent_signed;
  const bothSigned = contract?.parent_signed && contract?.tutor_signed;
  const canSign = isParent || isTutor;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-navy-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-navy-100 bg-white px-5 py-4 dark:border-navy-800 dark:bg-navy-900">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900 dark:text-white">
            <FileText size={20} /> {t('contract')}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-200 border-t-navy-700 dark:border-navy-700 dark:border-t-navy-300" />
          </div>
        ) : !contract ? (
          <div className="space-y-4 p-5">
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-100 dark:bg-navy-800">
                <FileText size={32} className="text-navy-400 dark:text-navy-500" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-navy-900 dark:text-white">
                {t('contract')}
              </h3>
              <p className="mt-1 max-w-xs text-sm text-navy-500 dark:text-navy-400">
                {lang === 'en'
                  ? 'Generate a contract for this booking with terms, payment breakdown, and cancellation policy.'
                  : 'Générez un contrat avec les conditions, le détail du paiement et la politique d\'annulation.'}
              </p>

              {/* Summary preview */}
              <div className="mt-6 w-full space-y-2 rounded-xl bg-navy-50 p-4 text-left dark:bg-navy-800/50">
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('hourlyRate')}</span>
                  <span className="font-semibold text-navy-900 dark:text-white">{booking.hourly_rate.toLocaleString()} {t('fcfa')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('duration')}</span>
                  <span className="font-semibold text-navy-900 dark:text-white">{booking.duration_hours}h</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('subject')}</span>
                  <span className="font-semibold text-navy-900 dark:text-white">
                    {lang === 'fr' && booking.subject?.name_fr ? booking.subject.name_fr : booking.subject?.name}
                  </span>
                </div>
                <div className="h-px bg-navy-200 dark:bg-navy-700" />
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('tutorAmount')}</span>
                  <span className="font-semibold text-navy-700 dark:text-navy-300">{tutorAmount.toLocaleString()} {t('fcfa')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('serviceFee')}</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">{appFee.toLocaleString()} {t('fcfa')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-navy-700 dark:text-navy-200">{t('totalToPay')}</span>
                  <span className="font-bold text-navy-900 dark:text-white">{totalToPay.toLocaleString()} {t('fcfa')}</span>
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            <button onClick={handleGenerate} disabled={generating || !isParent} className="btn-primary w-full">
              {generating ? t('loading') : t('generateContract')}
            </button>
            {!isParent && !isAdmin && (
              <p className="text-center text-xs text-navy-400 dark:text-navy-500">
                {lang === 'en' ? 'Only the parent can generate the contract.' : 'Seul le parent peut générer le contrat.'}
              </p>
            )}
            {isAdmin && (
              <p className="text-center text-xs text-navy-400 dark:text-navy-500">
                {lang === 'en' ? 'Only the parent can generate contracts. You can view them once created.' : 'Seul le parent peut générer les contrats. Vous pouvez les consulter une fois créés.'}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4 p-5">
            {/* Contract document */}
            <div className="rounded-xl border border-navy-200 bg-gradient-to-br from-white to-navy-50/50 p-5 dark:border-navy-700 dark:from-navy-800 dark:to-navy-900">
              <div className="mb-4 border-b border-navy-100 pb-3 dark:border-navy-700">
                <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">
                  {t('appName')} — {t('contract')}
                </h3>
                <p className="mt-0.5 text-xs text-navy-400 dark:text-navy-500">
                  {booking.session_date} • {booking.session_time}
                </p>
              </div>

              <div className="space-y-3 text-sm text-navy-700 dark:text-navy-200">
                {/* Parties */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase text-navy-400 dark:text-navy-500">{t('partyParent')}</p>
                    <p className="font-semibold text-navy-900 dark:text-white">{booking.parent?.full_name}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-navy-400 dark:text-navy-500">{t('partyTutor')}</p>
                    <p className="font-semibold text-navy-900 dark:text-white">{booking.tutor?.full_name}</p>
                  </div>
                </div>

                <div className="h-px bg-navy-100 dark:bg-navy-700" />

                {/* Session details */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-navy-400 dark:text-navy-500">{t('sessionDetails')}</p>
                  <div className="flex justify-between">
                    <span>{t('subject')}</span>
                    <span className="font-semibold">{lang === 'fr' && booking.subject?.name_fr ? booking.subject.name_fr : booking.subject?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('duration')}</span>
                    <span className="font-semibold">{booking.duration_hours}h</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('sessionType')}</span>
                    <span className="font-semibold">{booking.teaching_method === 'home' ? t('methodHome') : t('methodOnline')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('hourlyRateContract')}</span>
                    <span className="font-semibold">{booking.hourly_rate.toLocaleString()} {t('fcfa')}{t('perHour')}</span>
                  </div>
                </div>

                <div className="h-px bg-navy-100 dark:bg-navy-700" />

                {/* Payment breakdown */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-navy-400 dark:text-navy-500">{t('paymentBreakdown')}</p>
                  <div className="flex justify-between">
                    <span>{t('tutorAmount')}</span>
                    <span className="font-semibold">{tutorAmount.toLocaleString()} {t('fcfa')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('serviceFee')}</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">{appFee.toLocaleString()} {t('fcfa')}</span>
                  </div>
                  <div className="flex justify-between border-t border-navy-100 pt-1 dark:border-navy-700">
                    <span className="font-semibold">{t('totalToPay')}</span>
                    <span className="font-bold">{totalToPay.toLocaleString()} {t('fcfa')}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-blue-50 px-3 py-2 dark:bg-blue-900/20">
                  <Shield size={14} className="mt-0.5 shrink-0 text-blue-500 dark:text-blue-400" />
                  <p className="text-xs text-blue-700 dark:text-blue-400">{t('paymentToPlatform')}</p>
                </div>

                <div className="h-px bg-navy-100 dark:bg-navy-700" />

                {/* Terms */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-navy-400 dark:text-navy-500">{t('contractTerms')}</p>
                  {contract.terms_text.split('\n').map((line, i) => (
                    line.trim() ? <p key={i} className="text-xs leading-relaxed">{line}</p> : <div key={i} className="h-1" />
                  ))}
                </div>

                <div className="h-px bg-navy-100 dark:bg-navy-700" />

                {/* Cancellation policy */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-navy-400 dark:text-navy-500">{t('cancellationPolicy')}</p>
                  <p className="text-xs leading-relaxed">{contract.cancellation_rules}</p>
                </div>
              </div>
            </div>

            {/* Signature status */}
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl bg-navy-50 px-4 py-3 dark:bg-navy-800/50">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-navy-400" />
                  <span className="text-sm font-semibold text-navy-700 dark:text-navy-200">{t('partyParent')}</span>
                </div>
                {contract.parent_signed ? (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <Check size={14} /> {t('signed')}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-navy-400 dark:text-navy-500">
                    <Clock size={14} /> {t('notSigned')}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between rounded-xl bg-navy-50 px-4 py-3 dark:bg-navy-800/50">
                <div className="flex items-center gap-2">
                  <User size={16} className="text-navy-400" />
                  <span className="text-sm font-semibold text-navy-700 dark:text-navy-200">{t('partyTutor')}</span>
                </div>
                {contract.tutor_signed ? (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <Check size={14} /> {t('signed')}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-navy-400 dark:text-navy-500">
                    <Clock size={14} /> {t('notSigned')}
                  </span>
                )}
              </div>
            </div>

            {/* Status message */}
            {bothSigned && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 dark:bg-emerald-900/20">
                <FileSignature size={18} className="text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{t('bothSigned')}</span>
              </div>
            )}
            {!bothSigned && mySigned && !otherSigned && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 dark:bg-amber-900/20">
                <Clock size={18} className="text-amber-600 dark:text-amber-400" />
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">{t('waitingOtherParty')}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}
            {success && (
              <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                {success}
              </div>
            )}

            {/* Sign button */}
            {!mySigned && canSign && (
              <button onClick={handleSign} disabled={signing} className="btn-primary w-full">
                <PenLine size={18} /> {signing ? t('loading') : t('signContract')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
