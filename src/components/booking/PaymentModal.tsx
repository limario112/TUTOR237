import { useState, useEffect, useCallback } from 'react';
import { X, Smartphone, Check, Clock, AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import type { BookingWithDetails, Payment, PaymentMethod } from '@/lib/types';

interface PaymentModalProps {
  booking: BookingWithDetails;
  onClose: () => void;
  onPaid?: () => void;
}

const APP_FEE_PERCENT = 10;

const PLATFORM_NUMBERS: Record<PaymentMethod, string> = {
  mtn: '',
  orange: '698 683 410',
};

export function PaymentModal({ booking, onClose, onPaid }: PaymentModalProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('mtn');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const isParent = profile?.id === booking.parent_id;
  const isAdmin = profile?.role === 'admin';

  const sessionTotal = booking.hourly_rate * booking.duration_hours;
  const appFee = Math.round(sessionTotal * APP_FEE_PERCENT / 100);
  const tutorAmount = sessionTotal - appFee;
  const totalToPay = sessionTotal + appFee;

  const loadPayment = useCallback(async () => {
    setLoading(true);
    const { data, error: err } = await supabase
      .from('payments')
      .select('*')
      .eq('booking_id', booking.id)
      .maybeSingle();

    if (err) {
      setError(err.message);
    } else {
      setPayment(data as Payment | null);
    }
    setLoading(false);
  }, [booking.id]);

  useEffect(() => {
    loadPayment();
  }, [loadPayment]);

  const generateTransactionRef = () => {
    const prefix = method === 'mtn' ? 'MTN' : 'ORG';
    const random = Math.random().toString(36).substring(2, 10).toUpperCase();
    const timestamp = Date.now().toString().slice(-6);
    return `${prefix}-${timestamp}-${random}`;
  };

  const handlePay = async () => {
    if (!profile) return;
    if (!phone.trim()) {
      setError(t('enterPhone'));
      return;
    }

    setProcessing(true);
    setError(null);

    const txRef = generateTransactionRef();

    const { data, error: err } = await supabase
      .from('payments')
      .insert({
        booking_id: booking.id,
        parent_id: profile.id,
        tutor_id: booking.tutor_id,
        amount: totalToPay,
        tutor_amount: tutorAmount,
        app_fee: appFee,
        payment_method: method,
        phone_number: phone.trim(),
        status: 'pending',
        transaction_ref: txRef,
      })
      .select()
      .maybeSingle();

    if (err || !data) {
      setError(err?.message ?? t('error'));
      setProcessing(false);
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));

    const { data: confirmed, error: confirmErr } = await supabase
      .from('payments')
      .update({ status: 'confirmed', updated_at: new Date().toISOString() })
      .eq('id', data.id)
      .select()
      .maybeSingle();

    if (confirmErr || !confirmed) {
      setError(t('error'));
      setProcessing(false);
      return;
    }

    await supabase.from('notifications').insert({
      user_id: booking.tutor_id,
      type: 'payment_confirmed',
      title: lang === 'en' ? 'Payment received by platform' : 'Paiement reçu par la plateforme',
      body: `${totalToPay.toLocaleString()} ${t('fcfa')} — ${method === 'mtn' ? t('mtnMobileMoney') : t('orangeMoney')}`,
      data: { booking_id: booking.id, payment_id: confirmed.id },
    });

    setPayment(confirmed as Payment);
    setSuccess(true);
    setProcessing(false);
    onPaid?.();
  };

  const methodIcon = (m: PaymentMethod) => {
    if (m === 'mtn') {
      return (
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400 font-display text-sm font-black text-black">
          MTN
        </div>
      );
    }
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 font-display text-sm font-black text-white">
        OM
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-navy-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-navy-100 bg-white px-5 py-4 dark:border-navy-800 dark:bg-navy-900">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900 dark:text-white">
            <Smartphone size={20} /> {t('payment')}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-200 border-t-navy-700 dark:border-navy-700 dark:border-t-navy-300" />
          </div>
        ) : success || (payment && payment.status === 'confirmed') ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle2 size={36} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
              {t('paymentSuccess')}
            </h3>
            <div className="mt-4 w-full space-y-2 rounded-xl bg-navy-50 p-4 text-left dark:bg-navy-800/50">
              <div className="flex justify-between text-sm">
                <span className="text-navy-500 dark:text-navy-400">{t('totalToPay')}</span>
                <span className="font-bold text-navy-900 dark:text-white">{(payment?.amount ?? totalToPay).toLocaleString()} {t('fcfa')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-navy-500 dark:text-navy-400">{t('tutorAmount')}</span>
                <span className="font-semibold text-navy-700 dark:text-navy-300">{(payment?.tutor_amount ?? tutorAmount).toLocaleString()} {t('fcfa')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-navy-500 dark:text-navy-400">{t('serviceFee')}</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">{(payment?.app_fee ?? appFee).toLocaleString()} {t('fcfa')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-navy-500 dark:text-navy-400">{t('paymentMethod')}</span>
                <span className="font-semibold text-navy-900 dark:text-white">
                  {payment?.payment_method === 'mtn' ? t('mtnMobileMoney') : t('orangeMoney')}
                </span>
              </div>
              {payment?.transaction_ref && (
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('transactionRef')}</span>
                  <span className="font-mono text-xs text-navy-700 dark:text-navy-300">{payment.transaction_ref}</span>
                </div>
              )}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
              <Shield size={16} className="mt-0.5 shrink-0 text-blue-500 dark:text-blue-400" />
              <p className="text-xs text-blue-700 dark:text-blue-400">
                {lang === 'en'
                  ? 'The tutor will receive their payout from the platform within 48 hours after the session.'
                  : 'Le tuteur recevra son paiement de la plateforme dans les 48 heures après la séance.'}
              </p>
            </div>
          </div>
        ) : processing ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-100 dark:bg-navy-800">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-navy-200 border-t-navy-700 dark:border-navy-700 dark:border-t-navy-300" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
              {t('paymentProcessing')}
            </h3>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              {method === 'mtn' ? t('mtnMobileMoney') : t('orangeMoney')} • {phone}
            </p>
            <div className="mt-4 w-full rounded-xl bg-amber-50 px-4 py-3 dark:bg-amber-900/20">
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {lang === 'en'
                  ? 'You will receive a USSD prompt on your phone to confirm the payment to TUTOR237.'
                  : 'Vous recevrez une invite USSD sur votre téléphone pour confirmer le paiement à TUTOR237.'}
              </p>
            </div>
          </div>
        ) : payment && payment.status === 'pending' ? (
          <div className="space-y-4 p-5">
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                <Clock size={36} className="text-amber-600 dark:text-amber-400" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
                {t('paymentPending')}
              </h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                {totalToPay.toLocaleString()} {t('fcfa')}
              </p>
            </div>
          </div>
        ) : !isParent && !isAdmin ? (
          <div className="space-y-4 p-5">
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-100 dark:bg-navy-800">
                <Smartphone size={32} className="text-navy-400 dark:text-navy-500" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-navy-900 dark:text-white">
                {t('payment')}
              </h3>
              <p className="mt-1 max-w-xs text-sm text-navy-500 dark:text-navy-400">
                {lang === 'en'
                  ? 'The parent will complete the payment to the platform for this booking.'
                  : 'Le parent effectuera le paiement à la plateforme pour cette réservation.'}
              </p>
            </div>
            {payment && (
              <div className="rounded-xl bg-navy-50 p-4 dark:bg-navy-800/50">
                <div className="flex justify-between text-sm">
                  <span className="text-navy-500 dark:text-navy-400">{t('paymentMethod')}</span>
                  <span className="font-semibold text-navy-900 dark:text-white">
                    {payment.payment_method === 'mtn' ? t('mtnMobileMoney') : t('orangeMoney')}
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-4 p-5">
              {/* Amount summary with breakdown */}
              <div className="rounded-xl bg-gradient-to-br from-navy-800 to-navy-950 p-4 text-white">
                <p className="text-xs text-navy-300">{t('totalToPay')}</p>
                <p className="mt-1 font-display text-3xl font-black">
                  {totalToPay.toLocaleString()} <span className="text-lg">{t('fcfa')}</span>
                </p>
                <div className="mt-3 space-y-1.5 border-t border-navy-700 pt-3 text-xs">
                  <div className="flex justify-between text-navy-300">
                    <span>{t('tutorAmount')}</span>
                    <span>{tutorAmount.toLocaleString()} {t('fcfa')}</span>
                  </div>
                  <div className="flex justify-between text-navy-300">
                    <span>{t('serviceFee')}</span>
                    <span>{appFee.toLocaleString()} {t('fcfa')}</span>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 border-t border-navy-700 pt-3 text-xs text-navy-300">
                  <span>{booking.subject?.name}</span>
                  <span>•</span>
                  <span>{booking.duration_hours}h</span>
                  <span>•</span>
                  <span>{booking.hourly_rate.toLocaleString()} {t('fcfa')}/{t('perHour')}</span>
                </div>
              </div>

              {/* Platform payment notice */}
              <div className="flex items-start gap-2 rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
                <Shield size={16} className="mt-0.5 shrink-0 text-blue-500 dark:text-blue-400" />
                <p className="text-xs text-blue-700 dark:text-blue-400">{t('paymentToPlatform')}</p>
              </div>

              {/* Payment method selection */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                  {t('paymentMethod')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMethod('mtn')}
                    className={`flex items-center gap-3 rounded-xl border-2 p-3 transition-all ${
                      method === 'mtn'
                        ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-900/20'
                        : 'border-navy-200 dark:border-navy-700'
                    }`}
                  >
                    {methodIcon('mtn')}
                    <div className="text-left">
                      <p className="text-sm font-bold text-navy-900 dark:text-white">MTN</p>
                      <p className="text-xs text-navy-500 dark:text-navy-400">Mobile Money</p>
                    </div>
                    {method === 'mtn' && <Check size={18} className="ml-auto text-yellow-500" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod('orange')}
                    className={`flex items-center gap-3 rounded-xl border-2 p-3 transition-all ${
                      method === 'orange'
                        ? 'border-orange-400 bg-orange-50 dark:bg-orange-900/20'
                        : 'border-navy-200 dark:border-navy-700'
                    }`}
                  >
                    {methodIcon('orange')}
                    <div className="text-left">
                      <p className="text-sm font-bold text-navy-900 dark:text-white">Orange</p>
                      <p className="text-xs text-navy-500 dark:text-navy-400">Orange Money</p>
                    </div>
                    {method === 'orange' && <Check size={18} className="ml-auto text-orange-500" />}
                  </button>
                </div>
              </div>

              {/* Platform payment number — where to send the money */}
              <div className="rounded-xl border-2 border-gold-200 bg-gold-50 p-4 dark:border-gold-800 dark:bg-gold-900/20">
                <p className="text-xs font-semibold text-gold-700 dark:text-gold-400">
                  {lang === 'en' ? 'Send payment to this platform number:' : 'Envoyez le paiement à ce numéro de plateforme :'}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  {methodIcon(method)}
                  <div>
                    <p className="font-display text-lg font-black tracking-wide text-navy-900 dark:text-white">
                      {PLATFORM_NUMBERS[method] || (lang === 'en' ? 'To be configured' : 'À configurer')}
                    </p>
                    <p className="text-[10px] text-navy-400">
                      {method === 'mtn' ? t('mtnMobileMoney') : t('orangeMoney')} — TUTOR237
                    </p>
                  </div>
                </div>
              </div>

              {/* Phone number */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                  {t('mobileNumber')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input-field"
                  placeholder={lang === 'en' ? '6XX XXX XXX' : '6XX XXX XXX'}
                  required
                />
                <p className="mt-1 text-xs text-navy-400 dark:text-navy-500">
                  {lang === 'en'
                    ? 'Enter the number registered with your mobile money account'
                    : 'Entrez le numéro enregistré avec votre compte Mobile Money'}
                </p>
              </div>

              {/* Info note */}
              <div className="flex items-start gap-2 rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-blue-500 dark:text-blue-400" />
                <p className="text-xs text-blue-700 dark:text-blue-400">
                  {lang === 'en'
                    ? 'You will receive a confirmation prompt on your phone. Enter your PIN to authorize the payment to TUTOR237.'
                    : 'Vous recevrez une invite de confirmation sur votre téléphone. Entrez votre PIN pour autoriser le paiement à TUTOR237.'}
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {error}
                </div>
              )}

              <button onClick={handlePay} disabled={processing || !isParent} className="btn-primary w-full">
                {processing ? t('loading') : `${t('pay')} ${totalToPay.toLocaleString()} ${t('fcfa')}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
