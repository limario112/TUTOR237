import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Home, Video, X, Check, Phone, FileText, Smartphone, Star, CreditCard, FileCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { BookingStatusBadge } from '@/components/ui/Badges';
import { Spinner } from '@/components/ui/Spinner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { BookingWithDetails, BookingStatus } from '@/lib/types';

interface BookingsListProps {
  onGenerateQR: (bookingId: string) => void;
  onContract: (booking: BookingWithDetails) => void;
  onPayment: (booking: BookingWithDetails) => void;
  onReview: (booking: BookingWithDetails) => void;
}

type ConfirmState =
  | { kind: 'cancel'; booking: BookingWithDetails }
  | { kind: 'reject'; booking: BookingWithDetails }
  | null;

export function BookingsList({ onGenerateQR, onContract, onPayment, onReview }: BookingsListProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set());
  const [contractMap, setContractMap] = useState<Record<string, { parent_signed: boolean; tutor_signed: boolean }>>({});
  const [paymentMap, setPaymentMap] = useState<Record<string, { status: string }>>({});

  useEffect(() => {
    loadBookings();
  }, [profile]);

  const loadBookings = async () => {
    if (!profile) return;
    setLoading(true);
    let query = supabase
      .from('bookings')
      .select(`
        *,
        parent:profiles!parent_id(id, full_name, avatar_url, phone),
        tutor:profiles!tutor_id(id, full_name, avatar_url, phone),
        student:students(id, name, school_level),
        subject:subjects(id, name, name_fr),
        city:cities(id, name)
      `)
      .order('session_date', { ascending: false });

    if (profile.role === 'tutor') {
      query = query.eq('tutor_id', profile.id);
    } else if (profile.role === 'parent') {
      query = query.eq('parent_id', profile.id);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error loading bookings:', error);
    } else {
      const list = data as BookingWithDetails[];
      setBookings(list);
      loadRelatedData(list);
    }
    setLoading(false);
  };

  const loadRelatedData = async (list: BookingWithDetails[]) => {
    const ids = list.map((b) => b.id);
    if (ids.length === 0) return;

    const [contractsRes, paymentsRes, reviewsRes] = await Promise.all([
      supabase.from('contracts').select('booking_id, parent_signed, tutor_signed').in('booking_id', ids),
      supabase.from('payments').select('booking_id, status').in('booking_id', ids),
      profile?.role === 'parent'
        ? supabase.from('reviews').select('booking_id').eq('parent_id', profile.id).in('booking_id', ids)
        : Promise.resolve({ data: null, error: null }),
    ]);

    const cMap: Record<string, { parent_signed: boolean; tutor_signed: boolean }> = {};
    (contractsRes.data ?? []).forEach((c) => {
      cMap[c.booking_id] = { parent_signed: c.parent_signed, tutor_signed: c.tutor_signed };
    });
    setContractMap(cMap);

    const pMap: Record<string, { status: string }> = {};
    (paymentsRes.data ?? []).forEach((p) => {
      pMap[p.booking_id] = { status: p.status };
    });
    setPaymentMap(pMap);

    const rIds = new Set<string>();
    (reviewsRes.data ?? []).forEach((r) => rIds.add(r.booking_id));
    setReviewedIds(rIds);
  };

  const handleAccept = async (id: string) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'accepted', tutor_accepted: true, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) loadBookings();
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    const { booking, kind } = confirm;
    if (kind === 'cancel') {
      const { error } = await supabase
        .from('bookings')
        .update({
          status: 'cancelled',
          cancelled_by: profile?.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking.id);
      if (!error) loadBookings();
    } else if (kind === 'reject') {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'rejected', updated_at: new Date().toISOString() })
        .eq('id', booking.id);
      if (!error) loadBookings();
    }
    setConfirm(null);
  };

  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);
  const filters: { val: BookingStatus | 'all'; label: string }[] = [
    { val: 'all', label: t('all') },
    { val: 'pending', label: t('pending') },
    { val: 'accepted', label: t('accepted') },
    { val: 'completed', label: t('completed') },
    { val: 'cancelled', label: t('cancelled') },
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
          <h1 className="font-display text-2xl font-bold text-white">{t('bookings')}</h1>
          <p className="mt-1 text-sm text-navy-300">{bookings.length} {t('totalBookings')}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        {/* Filter tabs */}
        <div className="mb-4 flex gap-2 overflow-x-auto scrollbar-hide">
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

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Calendar size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'No bookings here yet' : 'Aucune réservation'}
            </p>
            {profile?.role === 'parent' && filter === 'all' && (
              <p className="mt-1 text-xs text-navy-400">{t('findTutorPrompt')}</p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => {
              const otherParty = profile?.role === 'tutor' ? b.parent : b.tutor;
              const isTutor = profile?.role === 'tutor';
              const isAdmin = profile?.role === 'admin';
              const contract = contractMap[b.id];
              const payment = paymentMap[b.id];
              const reviewed = reviewedIds.has(b.id);
              return (
                <div key={b.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <Avatar src={otherParty?.avatar_url} name={otherParty?.full_name} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate font-display text-sm font-bold text-navy-900 dark:text-white">
                          {otherParty?.full_name}
                        </h3>
                        <BookingStatusBadge status={b.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-navy-500 dark:text-navy-400">
                        {b.student?.name} • {lang === 'fr' && b.subject?.name_fr ? b.subject.name_fr : b.subject?.name}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-navy-400 dark:text-navy-500">
                        <span className="flex items-center gap-1"><Calendar size={12} /> {b.session_date}</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> {b.session_time}</span>
                        <span className="flex items-center gap-1">
                          {b.teaching_method === 'home' ? <Home size={12} /> : <Video size={12} />}
                          {b.teaching_method === 'home' ? t('methodHome') : t('methodOnline')}
                        </span>
                      </div>
                      {b.location_address && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-navy-400">
                          <MapPin size={12} /> {b.location_address}
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-navy-900 dark:text-white">
                          {(b.hourly_rate * b.duration_hours).toLocaleString()} {t('fcfa')}
                        </span>
                        <span className="text-xs text-navy-400">{b.duration_hours}h</span>
                      </div>

                      {/* Status indicators for accepted/completed */}
                      {(b.status === 'accepted' || b.status === 'completed') && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {contract && (
                            <span className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              contract.parent_signed && contract.tutor_signed
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                                : 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400'
                            }`}>
                              <FileCheck size={11} />
                              {contract.parent_signed && contract.tutor_signed ? t('signed') : t('notSigned')}
                            </span>
                          )}
                          {payment && (
                            <span className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                              payment.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                                : 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400'
                            }`}>
                              <CreditCard size={11} />
                              {payment.status === 'confirmed' ? t('paymentConfirmed') : t('paymentPending')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  {b.status === 'pending' && isTutor && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => handleAccept(b.id)} className="btn-primary flex-1 py-2.5 text-xs">
                        <Check size={16} /> {t('accept')}
                      </button>
                      <button onClick={() => setConfirm({ kind: 'reject', booking: b })} className="btn-outline flex-1 py-2.5 text-xs border-red-200 text-red-600 dark:border-red-800 dark:text-red-400">
                        <X size={16} /> {t('reject')}
                      </button>
                    </div>
                  )}
                  {(b.status === 'pending' || b.status === 'accepted') && !isTutor && !isAdmin && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => setConfirm({ kind: 'cancel', booking: b })} className="btn-outline flex-1 py-2.5 text-xs">
                        {t('cancel')}
                      </button>
                      {b.status === 'accepted' && (
                        <>
                          <button onClick={() => onContract(b)} className="btn-outline flex-1 py-2.5 text-xs">
                            <FileText size={16} /> {t('contract')}
                          </button>
                          <button onClick={() => onPayment(b)} className="btn-primary flex-1 py-2.5 text-xs">
                            <Smartphone size={16} /> {t('payNow')}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                  {b.status === 'accepted' && isTutor && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => onContract(b)} className="btn-outline flex-1 py-2.5 text-xs">
                        <FileText size={16} /> {t('contract')}
                      </button>
                      <button onClick={() => onGenerateQR(b.id)} className="btn-primary flex-1 py-2.5 text-xs">
                        {t('scanQR')}
                      </button>
                    </div>
                  )}
                  {b.status === 'accepted' && isAdmin && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => onContract(b)} className="btn-outline flex-1 py-2.5 text-xs">
                        <FileText size={16} /> {t('viewContract')}
                      </button>
                      <button onClick={() => onPayment(b)} className="btn-primary flex-1 py-2.5 text-xs">
                        <Smartphone size={16} /> {t('viewPayment')}
                      </button>
                    </div>
                  )}
                  {/* Review action for completed bookings (parents only) */}
                  {b.status === 'completed' && !isTutor && !isAdmin && (
                    <div className="mt-3">
                      {reviewed ? (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-navy-50 py-2.5 text-xs font-semibold text-navy-400 dark:bg-navy-800/50">
                          <Star size={14} className="fill-gold-400 text-gold-400" />
                          {t('alreadyReviewed')}
                        </div>
                      ) : (
                        <button onClick={() => onReview(b)} className="btn-outline w-full py-2.5 text-xs">
                          <Star size={16} /> {t('leaveReview')}
                        </button>
                      )}
                    </div>
                  )}
                  {otherParty?.phone && (b.status === 'accepted' || b.status === 'completed') && (
                    <a href={`tel:${otherParty.phone}`} className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-navy-500 dark:text-navy-400">
                      <Phone size={14} /> {otherParty.phone}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'cancel' ? t('cancel') : t('reject')}
        message={confirm?.kind === 'cancel' ? t('cancelConfirm') : t('rejectConfirm')}
        confirmLabel={confirm?.kind === 'cancel' ? t('yesCancel') : t('reject')}
        cancelLabel={t('cancel')}
        danger
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
