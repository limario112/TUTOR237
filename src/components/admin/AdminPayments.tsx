import { useEffect, useState, useCallback } from 'react';
import { Smartphone, Check, Clock, TrendingUp, Wallet, Filter, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';

interface PaymentWithDetails {
  id: string;
  booking_id: string;
  parent_id: string;
  tutor_id: string;
  amount: number;
  tutor_amount: number;
  app_fee: number;
  payment_method: 'mtn' | 'orange';
  phone_number: string;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  transaction_ref: string | null;
  tutor_paid: boolean;
  tutor_paid_at: string | null;
  created_at: string;
  updated_at: string;
  parent: { id: string; full_name: string; avatar_url: string | null };
  tutor: { id: string; full_name: string; avatar_url: string | null };
  booking: { id: string; session_date: string; subject: { id: string; name: string; name_fr: string | null } };
}

type FilterTab = 'all' | 'confirmed' | 'pending' | 'awaiting_payout';

export function AdminPayments() {
  const { t, lang } = useLang();
  const [payments, setPayments] = useState<PaymentWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [payingOut, setPayingOut] = useState<string | null>(null);
  const [stats, setStats] = useState({ totalRevenue: 0, pendingPayouts: 0, totalPayouts: 0, confirmedCount: 0 });

  const loadPayments = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('payments')
      .select(`
        *,
        parent:profiles!parent_id(id, full_name, avatar_url),
        tutor:profiles!tutor_id(id, full_name, avatar_url),
        booking:bookings(id, session_date, subject:subjects(id, name, name_fr))
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading payments:', error);
    } else {
      const typed = (data ?? []) as unknown as PaymentWithDetails[];
      setPayments(typed);

      const confirmed = typed.filter((p) => p.status === 'confirmed');
      const totalRevenue = confirmed.reduce((sum, p) => sum + p.app_fee, 0);
      const pendingPayouts = confirmed.filter((p) => !p.tutor_paid).reduce((sum, p) => sum + p.tutor_amount, 0);
      const totalPayouts = confirmed.filter((p) => p.tutor_paid).reduce((sum, p) => sum + p.tutor_amount, 0);
      setStats({ totalRevenue, pendingPayouts, totalPayouts, confirmedCount: confirmed.length });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleMarkPaid = async (paymentId: string) => {
    setPayingOut(paymentId);
    const { error } = await supabase
      .from('payments')
      .update({ tutor_paid: true, tutor_paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', paymentId);

    if (!error) {
      loadPayments();
    }
    setPayingOut(null);
  };

  const filtered = payments.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'confirmed') return p.status === 'confirmed';
    if (filter === 'pending') return p.status === 'pending';
    if (filter === 'awaiting_payout') return p.status === 'confirmed' && !p.tutor_paid;
    return true;
  });

  const filters: { val: FilterTab; label: string }[] = [
    { val: 'all', label: t('allPayments') },
    { val: 'confirmed', label: t('confirmedPayments') },
    { val: 'pending', label: t('pending') },
    { val: 'awaiting_payout', label: t('awaitingPayout') },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-2xl font-bold text-white">{t('adminPayments')}</h1>
          <p className="mt-1 text-sm text-navy-300">{t('adminPaymentsDesc')}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4 space-y-4">
        {/* Revenue stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-emerald-500" />
              <span className="text-xs text-navy-400">{t('totalRevenue')}</span>
            </div>
            <p className="mt-1 font-display text-xl font-black text-navy-900 dark:text-white">
              {stats.totalRevenue.toLocaleString()} <span className="text-xs">{t('fcfa')}</span>
            </p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-amber-500" />
              <span className="text-xs text-navy-400">{t('pendingPayouts')}</span>
            </div>
            <p className="mt-1 font-display text-xl font-black text-navy-900 dark:text-white">
              {stats.pendingPayouts.toLocaleString()} <span className="text-xs">{t('fcfa')}</span>
            </p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <Wallet size={18} className="text-navy-500 dark:text-navy-300" />
              <span className="text-xs text-navy-400">{t('totalPayouts')}</span>
            </div>
            <p className="mt-1 font-display text-xl font-black text-navy-900 dark:text-white">
              {stats.totalPayouts.toLocaleString()} <span className="text-xs">{t('fcfa')}</span>
            </p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-emerald-500" />
              <span className="text-xs text-navy-400">{t('confirmedPayments')}</span>
            </div>
            <p className="mt-1 font-display text-xl font-black text-navy-900 dark:text-white">{stats.confirmedCount}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          <Filter size={16} className="mt-2 shrink-0 text-navy-400" />
          {filters.map((f) => (
            <button
              key={f.val}
              onClick={() => setFilter(f.val)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                filter === f.val
                  ? 'bg-navy-800 text-white dark:bg-navy-700'
                  : 'bg-navy-100 text-navy-500 dark:bg-navy-800 dark:text-navy-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Payment list */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Smartphone size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">{t('noPayments')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => (
              <div key={p.id} className="card p-4">
                {/* Parent → Tutor */}
                <div className="flex items-center gap-3">
                  <Avatar src={p.parent?.avatar_url} name={p.parent?.full_name} size={36} />
                  <div className="flex-1 text-center text-navy-300">
                    <span className="text-xs">{t('partyParent')}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-lg font-bold text-navy-700 dark:text-navy-200">{p.amount.toLocaleString()}</span>
                    <span className="text-[10px] text-navy-400">{t('fcfa')}</span>
                  </div>
                  <div className="flex-1 text-center text-navy-300">
                    <span className="text-xs">{t('partyTutor')}</span>
                  </div>
                  <Avatar src={p.tutor?.avatar_url} name={p.tutor?.full_name} size={36} />
                </div>

                {/* Payment breakdown */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                  <div>
                    <p className="text-[10px] uppercase text-navy-400">{t('tutorAmount')}</p>
                    <p className="text-sm font-bold text-navy-700 dark:text-navy-300">{p.tutor_amount.toLocaleString()} {t('fcfa')}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-navy-400">{t('serviceFee')}</p>
                    <p className="text-sm font-bold text-amber-600 dark:text-amber-400">{p.app_fee.toLocaleString()} {t('fcfa')}</p>
                  </div>
                </div>

                {/* Meta */}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-navy-400 dark:text-navy-500">
                  <span className="flex items-center gap-1">
                    <Smartphone size={12} />
                    {p.payment_method === 'mtn' ? t('mtnMobileMoney') : t('orangeMoney')}
                  </span>
                  <span>•</span>
                  <span>{p.parent?.full_name}</span>
                  <span>→</span>
                  <span>{p.tutor?.full_name}</span>
                </div>

                {p.transaction_ref && (
                  <p className="mt-1 font-mono text-[10px] text-navy-400 dark:text-navy-500">{p.transaction_ref}</p>
                )}

                {/* Status badges */}
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex gap-2">
                    {p.status === 'confirmed' ? (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                        <Check size={12} /> {t('parentPaid')}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                        <Clock size={12} /> {t('waitingParentPayment')}
                      </span>
                    )}
                    {p.tutor_paid && (
                      <span className="flex items-center gap-1 rounded-full bg-navy-100 px-2.5 py-1 text-[10px] font-semibold text-navy-700 dark:bg-navy-700 dark:text-navy-200">
                        <Check size={12} /> {t('paidToTutor')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Admin action: mark tutor as paid */}
                {p.status === 'confirmed' && !p.tutor_paid && (
                  <button
                    onClick={() => handleMarkPaid(p.id)}
                    disabled={payingOut === p.id}
                    className="btn-primary mt-3 w-full py-2.5 text-xs"
                  >
                    {payingOut === p.id ? t('loading') : `${t('markAsPaid')} — ${p.tutor_amount.toLocaleString()} ${t('fcfa')}`}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
