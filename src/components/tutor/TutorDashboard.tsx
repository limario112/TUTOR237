import { useEffect, useState } from 'react';
import { Calendar, Clock, Star, TrendingUp, Users, CheckCircle2, AlertCircle, Wallet, Banknote } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { BookingStatusBadge, VerificationBadge } from '@/components/ui/Badges';
import { StarRating } from '@/components/ui/StarRating';
import { Spinner } from '@/components/ui/Spinner';
import type { BookingWithDetails, TutorProfile, ReviewWithDetails } from '@/lib/types';
import type { NavTab } from '@/components/navigation/BottomNav';

interface TutorDashboardProps {
  onNavigate: (tab: NavTab) => void;
  onEditProfile: () => void;
}

export function TutorDashboard({ onNavigate, onEditProfile }: TutorDashboardProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ pending: 0, upcoming: 0, completed: 0 });
  const [earnings, setEarnings] = useState({ total: 0, pending: 0 });

  useEffect(() => {
    loadData();
  }, [profile?.id]);

  const loadData = async () => {
    if (!profile) return;
    setLoading(true);

    const { data: tpData } = await supabase
      .from('tutor_profiles')
      .select('*')
      .eq('user_id', profile.id)
      .maybeSingle();
    if (tpData) setTutorProfile(tpData as TutorProfile);

    // Accurate counts using head/count queries
    const [pendingRes, acceptedRes, completedRes] = await Promise.all([
      supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('tutor_id', profile.id).eq('status', 'pending'),
      supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('tutor_id', profile.id).eq('status', 'accepted'),
      supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('tutor_id', profile.id).eq('status', 'completed'),
    ]);
    setStats({
      pending: pendingRes.count ?? 0,
      upcoming: acceptedRes.count ?? 0,
      completed: completedRes.count ?? 0,
    });

    // Recent bookings for display
    const { data: bkData } = await supabase
      .from('bookings')
      .select(`
        *,
        parent:profiles!parent_id(id, full_name, avatar_url, phone),
        student:students(id, name, school_level),
        subject:subjects(id, name, name_fr)
      `)
      .eq('tutor_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(5);
    if (bkData) setBookings(bkData as BookingWithDetails[]);

    // Earnings from payments
    const { data: payData } = await supabase
      .from('payments')
      .select('tutor_amount, status, tutor_paid')
      .eq('tutor_id', profile.id);
    if (payData) {
      const total = payData
        .filter((p) => p.status === 'confirmed')
        .reduce((sum, p) => sum + (p.tutor_amount ?? 0), 0);
      const pending = payData
        .filter((p) => p.status === 'confirmed' && !p.tutor_paid)
        .reduce((sum, p) => sum + (p.tutor_amount ?? 0), 0);
      setEarnings({ total, pending });
    }

    if (tpData) {
      const { data: revData } = await supabase
        .from('reviews')
        .select(`*, parent:profiles!parent_id(id, full_name, avatar_url)`)
        .eq('tutor_profile_id', tpData.id)
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(3);
      if (revData) setReviews(revData as ReviewWithDetails[]);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  const pendingRequests = bookings.filter((b) => b.status === 'pending');
  const upcoming = bookings.filter((b) => b.status === 'accepted' && new Date(`${b.session_date}T${b.session_time}`) >= new Date());

  // If no tutor profile yet, prompt to create one
  if (!tutorProfile) {
    return (
      <div className="min-h-screen pb-24">
        <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-20">
          <div className="mx-auto max-w-md">
            <p className="text-sm text-navy-300">{t('welcomeBack')},</p>
            <h1 className="font-display text-2xl font-bold text-white">{profile?.full_name}</h1>
          </div>
        </div>
        <div className="mx-auto max-w-md px-4 -mt-14">
          <div className="card flex flex-col items-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-100 dark:bg-gold-900/30">
              <AlertCircle size={32} className="text-gold-600 dark:text-gold-400" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
              {lang === 'en' ? 'Complete your tutor profile' : 'Complétez votre profil de tuteur'}
            </h2>
            <p className="mt-2 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'Set up your profile to start receiving booking requests from parents.' : 'Configurez votre profil pour recevoir des demandes de réservation.'}
            </p>
            <button onClick={onEditProfile} className="btn-primary mt-4">
              {lang === 'en' ? 'Set Up Profile' : 'Configurer le profil'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-20">
        <div className="mx-auto max-w-md">
          <p className="text-sm text-navy-300">{t('welcomeBack')},</p>
          <h1 className="font-display text-2xl font-bold text-white">{profile?.full_name}</h1>
          <div className="mt-2">
            <VerificationBadge status={tutorProfile.verification_status} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 -mt-14 space-y-4">
        {/* Earnings summary */}
        <div className="card overflow-hidden p-0">
          <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-4">
            <div className="flex items-center gap-2 text-emerald-50">
              <Wallet size={18} />
              <span className="text-xs font-semibold uppercase tracking-wide">{t('earnings')}</span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-white">
              {earnings.total.toLocaleString()} <span className="text-sm font-normal">{t('fcfa')}</span>
            </p>
            <p className="text-xs text-emerald-100">{t('totalEarnings')}</p>
          </div>
          {earnings.pending > 0 && (
            <div className="flex items-center justify-between px-5 py-3">
              <span className="flex items-center gap-2 text-sm text-navy-600 dark:text-navy-300">
                <Banknote size={16} className="text-amber-500" />
                {t('pendingPayoutsTutor')}
              </span>
              <span className="font-display text-sm font-bold text-amber-600 dark:text-amber-400">
                {earnings.pending.toLocaleString()} {t('fcfa')}
              </span>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2">
          <StatCard icon={Clock} label={t('pendingRequests')} value={stats.pending} highlight={stats.pending > 0} />
          <StatCard icon={Calendar} label={t('upcomingSessions')} value={stats.upcoming} />
          <StatCard icon={CheckCircle2} label={t('completedSessions')} value={stats.completed} />
          <StatCard icon={Star} label={t('averageRating')} value={Number(tutorProfile.rating_avg.toFixed(1))} />
        </div>

        {/* Pending requests */}
        {pendingRequests.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('pendingRequests')}</h2>
              <button onClick={() => onNavigate('bookings')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
                {t('viewDetails')}
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {pendingRequests.map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 dark:bg-amber-900/20">
                  <Avatar src={b.parent?.avatar_url} name={b.parent?.full_name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{b.parent?.full_name}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">
                      {b.student?.name} • {b.subject?.name} • {b.session_date}
                    </p>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upcoming sessions */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('upcomingSessions')}</h2>
            <button onClick={() => onNavigate('schedule')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
              {t('viewDetails')}
            </button>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-sm text-navy-400">
              {lang === 'en' ? 'No upcoming sessions' : 'Aucune séance à venir'}
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {upcoming.slice(0, 3).map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                  <Avatar src={b.parent?.avatar_url} name={b.parent?.full_name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{b.parent?.full_name}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">
                      {b.subject?.name} • {b.session_date} • {b.session_time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent reviews */}
        {reviews.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('reviews')}</h2>
              <button onClick={() => onNavigate('reviews')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
                {t('viewDetails')}
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="border-l-2 border-gold-200 pl-3 dark:border-gold-700">
                  <div className="flex items-center gap-2">
                    <Avatar src={r.parent?.avatar_url} name={r.parent?.full_name} size={28} />
                    <span className="text-sm font-semibold text-navy-800 dark:text-navy-100">{r.parent?.full_name}</span>
                  </div>
                  <StarRating rating={r.rating} size={12} />
                  {r.comment && <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">{r.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Profile completion prompt */}
        {tutorProfile.verification_status === 'pending' && (
          <div className="card border-amber-200 p-5 dark:border-amber-800">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-500" />
              <div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white">
                  {lang === 'en' ? 'Verification in progress' : 'Vérification en cours'}
                </p>
                <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">
                  {lang === 'en' ? 'Your profile is being reviewed by our admin team. You will appear in search results once approved.' : 'Votre profil est examiné par notre équipe. Vous apparaîtrez dans les résultats une fois approuvé.'}
                </p>
                <button onClick={onEditProfile} className="btn-outline mt-3 py-2 text-xs">
                  {lang === 'en' ? 'Update Profile' : 'Mettre à jour'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, highlight }: { icon: typeof Calendar; label: string; value: number; highlight?: boolean }) {
  return (
    <div className={`card flex flex-col items-center p-3 text-center ${highlight ? 'ring-1 ring-amber-300/50 dark:ring-amber-700/30' : ''}`}>
      <Icon size={20} className={highlight ? 'text-amber-500' : 'text-gold-500'} />
      <p className="mt-1.5 font-display text-xl font-bold text-navy-900 dark:text-white">{value}</p>
      <p className="text-[10px] leading-tight text-navy-400">{label}</p>
    </div>
  );
}
