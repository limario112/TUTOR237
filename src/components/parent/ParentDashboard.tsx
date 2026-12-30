import { useEffect, useState } from 'react';
import { Calendar, Clock, Users, TrendingUp, Plus, ArrowRight, Smartphone, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { BookingStatusBadge } from '@/components/ui/Badges';
import { Spinner } from '@/components/ui/Spinner';
import type { BookingWithDetails, Student, TutorWithDetails } from '@/lib/types';
import type { NavTab } from '@/components/navigation/BottomNav';

interface ParentDashboardProps {
  onNavigate: (tab: NavTab) => void;
  onTutorClick: (tutorId: string) => void;
  onPayment?: (booking: BookingWithDetails) => void;
}

export function ParentDashboard({ onNavigate, onTutorClick, onPayment }: ParentDashboardProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
    const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [featuredTutors, setFeaturedTutors] = useState<TutorWithDetails[]>([]);
  const [paymentStatuses, setPaymentStatuses] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [profile]);

  const loadData = async () => {
    if (!profile) return;
    setLoading(true);

    const [bookingsRes, studentsRes, tutorsRes] = await Promise.all([
      supabase
        .from('bookings')
        .select(`
          *,
          tutor:profiles!tutor_id(id, full_name, avatar_url, phone),
          student:students(id, name, school_level),
          subject:subjects(id, name, name_fr),
          city:cities(id, name)
        `)
        .eq('parent_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(5),
      supabase.from('students').select('*').eq('parent_id', profile.id).order('created_at'),
      supabase
        .from('tutor_profiles')
        .select(`
          *,
          profile:profiles!user_id(id, full_name, avatar_url),
          city:cities(id, name),
          subjects:tutor_subjects(subject:subjects(id, name, name_fr)),
          qualifications:qualifications(degree, institution, year)
        `)
        .eq('verification_status', 'approved')
        .eq('is_featured', true)
        .limit(3),
    ]);

    if (bookingsRes.data) setBookings(bookingsRes.data as BookingWithDetails[]);
    if (studentsRes.data) setStudents(studentsRes.data as Student[]);
    if (tutorsRes.data) {
      setFeaturedTutors(
        tutorsRes.data.map((t) => ({
          ...t,
          subjects: (t.subjects ?? []).map((s: { subject: { id: string; name: string; name_fr: string | null } }) => s.subject),
          qualifications: t.qualifications ?? [],
        })) as TutorWithDetails[]
      );
    }

    const acceptedBookings = (bookingsRes.data ?? []).filter((b) => b.status === 'accepted');
    if (acceptedBookings.length > 0) {
      const bookingIds = acceptedBookings.map((b) => (b as { id: string }).id);
      const { data: payments } = await supabase
        .from('payments')
        .select('booking_id, status')
        .in('booking_id', bookingIds);
      if (payments) {
        const map: Record<string, string> = {};
        for (const p of payments as { booking_id: string; status: string }[]) {
          map[p.booking_id] = p.status;
        }
        setPaymentStatuses(map);
      }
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

  const upcomingBookings = bookings.filter((b) => b.status === 'accepted' || b.status === 'pending');
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const acceptedBookingsWithPayment = bookings
    .filter((b) => b.status === 'accepted')
    .map((b) => ({ booking: b, status: paymentStatuses[b.id] ?? 'none' }));

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-20">
        <div className="mx-auto max-w-md">
          <p className="text-sm text-navy-300">{t('welcomeBack')},</p>
          <h1 className="font-display text-2xl font-bold text-white">{profile?.full_name}</h1>
          <p className="mt-1 text-xs text-gold-400">{t('slogan')}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 -mt-14 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <StatCard icon={Calendar} label={t('activeBookings')} value={upcomingBookings.length} />
          <StatCard icon={Clock} label={t('completedSessions')} value={completedCount} />
          <StatCard icon={Users} label={t('totalStudents')} value={students.length} />
        </div>

        {/* Upcoming bookings */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('upcomingSessions')}</h2>
            <button onClick={() => onNavigate('bookings')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
              {t('viewDetails')}
            </button>
          </div>
          {upcomingBookings.length === 0 ? (
            <div className="mt-4 flex flex-col items-center py-6 text-center">
              <Calendar size={36} className="text-navy-200 dark:text-navy-700" />
              <p className="mt-2 text-sm text-navy-400">
                {lang === 'en' ? 'No upcoming sessions yet' : 'Aucune séance à venir'}
              </p>
              <button onClick={() => onNavigate('find-tutors')} className="btn-primary mt-3">
                {t('findTutors')}
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {upcomingBookings.slice(0, 3).map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                  <Avatar src={b.tutor?.avatar_url} name={b.tutor?.full_name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{b.tutor?.full_name}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">
                      {b.subject?.name} • {b.session_date} • {b.session_time}
                    </p>
                  </div>
                  <BookingStatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payment methods */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <Smartphone size={18} className="text-gold-500" /> {t('payment')}
            </h2>
            <button onClick={() => onNavigate('bookings')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
              {t('viewDetails')}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-yellow-50 p-3 dark:bg-yellow-900/20">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-yellow-400 text-xs font-black text-black">MTN</div>
              <div>
                <p className="text-xs font-bold text-navy-900 dark:text-white">MTN</p>
                <p className="text-[10px] text-navy-400">Mobile Money</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-orange-50 p-3 dark:bg-orange-900/20">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-xs font-black text-white">OM</div>
              <div>
                <p className="text-xs font-bold text-navy-900 dark:text-white">Orange</p>
                <p className="text-[10px] text-navy-400">Orange Money</p>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border-2 border-gold-200 bg-gold-50 p-3 dark:border-gold-800 dark:bg-gold-900/20">
            <p className="text-[10px] font-semibold uppercase text-gold-700 dark:text-gold-400">
              {lang === 'en' ? 'Platform Orange Money number' : 'Numéro Orange Money de la plateforme'}
            </p>
            <p className="mt-0.5 font-display text-base font-black tracking-wide text-navy-900 dark:text-white">
              698 683 410
            </p>
            <p className="text-[10px] text-navy-400">TUTOR237 — {lang === 'en' ? 'Send all payments here' : 'Envoyez tous les paiements ici'}</p>
          </div>

          <p className="mt-3 text-xs text-navy-400 dark:text-navy-500">
            {lang === 'en'
              ? 'Pay securely through the platform. A 10% service fee is added to the tutor rate.'
              : 'Payez en toute sécurité via la plateforme. Des frais de service de 10% sont ajoutés au taux du tuteur.'}
          </p>

          {acceptedBookingsWithPayment.length > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-semibold text-navy-500 dark:text-navy-400">{t('payment')}</p>
              {acceptedBookingsWithPayment.map((item) => (
                <div key={item.booking.id} className="flex items-center gap-2 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-navy-900 dark:text-white">
                      {item.booking.tutor?.full_name}
                    </p>
                    <p className="text-[10px] text-navy-400">
                      {item.booking.subject?.name} • {item.booking.session_date}
                    </p>
                  </div>
                  {item.status === 'confirmed' ? (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={14} /> {t('paymentConfirmed')}
                    </span>
                  ) : item.status === 'pending' ? (
                    <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">{t('paymentPending')}</span>
                  ) : onPayment ? (
                    <button
                      onClick={() => onPayment(item.booking)}
                      className="btn-primary px-3 py-1.5 text-[10px]"
                    >
                      <Smartphone size={12} /> {t('payNow')}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My children */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('myChildren')}</h2>
            <button onClick={() => onNavigate('profile')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
              {t('viewDetails')}
            </button>
          </div>
          {students.length === 0 ? (
            <div className="mt-4 flex flex-col items-center py-6 text-center">
              <Users size={36} className="text-navy-200 dark:text-navy-700" />
              <p className="mt-2 text-sm text-navy-400">
                {lang === 'en' ? 'Add your children to start booking' : 'Ajoutez vos enfants pour réserver'}
              </p>
              <button onClick={() => onNavigate('profile')} className="btn-outline mt-3">
                <Plus size={16} /> {t('addChild')}
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {students.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-200 dark:bg-navy-700">
                    <Users size={18} className="text-navy-600 dark:text-navy-200" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-navy-900 dark:text-white">{s.name}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">{t(s.school_level)}{s.school_name ? ` • ${s.school_name}` : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Featured tutors */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('featuredTutors')}</h2>
            <button onClick={() => onNavigate('find-tutors')} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
              {t('viewDetails')}
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {featuredTutors.map((tutor) => (
              <button
                key={tutor.id}
                onClick={() => onTutorClick(tutor.id)}
                className="flex w-full items-center gap-3 rounded-xl bg-navy-50 p-3 text-left transition-colors hover:bg-navy-100 dark:bg-navy-800/50 dark:hover:bg-navy-800"
              >
                <Avatar src={tutor.profile?.avatar_url} name={tutor.profile?.full_name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{tutor.profile?.full_name}</p>
                  <p className="text-xs text-navy-500 dark:text-navy-400">
                    {tutor.subjects[0] && (lang === 'fr' && tutor.subjects[0].name_fr ? tutor.subjects[0].name_fr : tutor.subjects[0].name)}
                  </p>
                </div>
                <span className="font-display text-sm font-bold text-navy-900 dark:text-white">
                  {tutor.hourly_rate_min.toLocaleString()} {t('fcfa')}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: number }) {
  return (
    <div className="card flex flex-col items-center p-3 text-center">
      <Icon size={20} className="text-gold-500" />
      <p className="mt-1.5 font-display text-xl font-bold text-navy-900 dark:text-white">{value}</p>
      <p className="text-[10px] leading-tight text-navy-400">{label}</p>
    </div>
  );
}
