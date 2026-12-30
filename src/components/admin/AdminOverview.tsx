import { useEffect, useState } from 'react';
import { Users, CheckCircle2, Clock, AlertCircle, TrendingUp, Calendar, Star, FileWarning, Wallet } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';
import type { NavTab } from '@/components/navigation/BottomNav';

interface AdminOverviewProps {
  onNavigate: (tab: NavTab) => void;
}

export function AdminOverview({ onNavigate }: AdminOverviewProps) {
  const { t, lang } = useLang();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTutors: 0,
    verifiedTutors: 0,
    pendingVerifications: 0,
    totalBookings: 0,
    activeBookings: 0,
    completedSessions: 0,
    openReports: 0,
    totalParents: 0,
    platformRevenue: 0,
    pendingPayouts: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);

    const [usersRes, tutorsRes, bookingsRes, reportsRes, paymentsRes] = await Promise.all([
      supabase.from('profiles').select('role').in('role', ['parent', 'tutor']),
      supabase.from('tutor_profiles').select('verification_status'),
      supabase.from('bookings').select('status'),
      supabase.from('reports').select('status').eq('status', 'open'),
      supabase.from('payments').select('status, app_fee, tutor_amount, tutor_paid'),
    ]);

    const users = usersRes.data ?? [];
    const tutors = tutorsRes.data ?? [];
    const bookings = bookingsRes.data ?? [];
    const reports = reportsRes.data ?? [];
    const payments = (paymentsRes.data ?? []) as { status: string; app_fee: number; tutor_amount: number; tutor_paid: boolean }[];
    const confirmedPayments = payments.filter((p) => p.status === 'confirmed');

    setStats({
      totalUsers: users.length,
      totalParents: users.filter((u) => u.role === 'parent').length,
      totalTutors: tutors.length,
      verifiedTutors: tutors.filter((t) => t.verification_status === 'approved').length,
      pendingVerifications: tutors.filter((t) => t.verification_status === 'pending' || t.verification_status === 'under_review').length,
      totalBookings: bookings.length,
      activeBookings: bookings.filter((b) => b.status === 'pending' || b.status === 'accepted').length,
      completedSessions: bookings.filter((b) => b.status === 'completed').length,
      openReports: reports.length,
      platformRevenue: confirmedPayments.reduce((sum, p) => sum + p.app_fee, 0),
      pendingPayouts: confirmedPayments.filter((p) => !p.tutor_paid).reduce((sum, p) => sum + p.tutor_amount, 0),
    });
    setLoading(false);
  };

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
          <h1 className="font-display text-2xl font-bold text-white">{t('overview')}</h1>
          <p className="mt-1 text-sm text-navy-300">{lang === 'en' ? 'Platform statistics & activity' : 'Statistiques de la plateforme'}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4 space-y-4">
        {/* Key metrics */}
        <div className="grid grid-cols-2 gap-3">
          <MetricCard icon={Users} label={t('totalUsers')} value={stats.totalUsers} color="navy" />
          <MetricCard icon={CheckCircle2} label={t('verifiedTutors')} value={stats.verifiedTutors} color="emerald" />
          <MetricCard icon={Clock} label={t('pendingVerifications')} value={stats.pendingVerifications} color="amber" onClick={() => onNavigate('tutors')} />
          <MetricCard icon={Calendar} label={t('activeBookings')} value={stats.activeBookings} color="navy" />
          <MetricCard icon={TrendingUp} label={t('completedSessions')} value={stats.completedSessions} color="emerald" />
          <MetricCard icon={FileWarning} label={t('reports')} value={stats.openReports} color="red" onClick={() => onNavigate('reports')} />
        </div>

        {/* Revenue stats */}
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => onNavigate('payments')} className="card flex flex-col items-center p-4 text-center cursor-pointer transition-all hover:shadow-card-hover">
            <TrendingUp size={22} className="text-emerald-500" />
            <p className="mt-2 font-display text-xl font-black text-navy-900 dark:text-white">
              {stats.platformRevenue.toLocaleString()}
            </p>
            <p className="text-[10px] leading-tight text-navy-400">{t('totalRevenue')}</p>
          </button>
          <button onClick={() => onNavigate('payments')} className="card flex flex-col items-center p-4 text-center cursor-pointer transition-all hover:shadow-card-hover">
            <Wallet size={22} className="text-amber-500" />
            <p className="mt-2 font-display text-xl font-black text-navy-900 dark:text-white">
              {stats.pendingPayouts.toLocaleString()}
            </p>
            <p className="text-[10px] leading-tight text-navy-400">{t('pendingPayouts')}</p>
          </button>
        </div>

        {/* User breakdown */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{lang === 'en' ? 'User Breakdown' : 'Répartition des utilisateurs'}</h2>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-navy-600 dark:text-navy-300">
                <Users size={16} className="text-navy-400" />
                {t('parent')}
              </span>
              <span className="font-display text-lg font-bold text-navy-900 dark:text-white">{stats.totalParents}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-navy-600 dark:text-navy-300">
                <Star size={16} className="text-gold-500" />
                {t('tutor')}
              </span>
              <span className="font-display text-lg font-bold text-navy-900 dark:text-white">{stats.totalTutors}</span>
            </div>
            <div className="flex items-center justify-between border-t border-navy-100 pt-3 dark:border-navy-800">
              <span className="text-sm font-semibold text-navy-700 dark:text-navy-200">{t('totalUsers')}</span>
              <span className="font-display text-xl font-bold text-navy-900 dark:text-white">{stats.totalUsers}</span>
            </div>
          </div>
        </div>

        {/* Tutor verification status */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{lang === 'en' ? 'Tutor Verification' : 'Vérification des tuteurs'}</h2>
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={16} /> {t('verified')}
              </span>
              <span className="font-bold text-navy-900 dark:text-white">{stats.verifiedTutors}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <Clock size={16} /> {t('pending')}
              </span>
              <span className="font-bold text-navy-900 dark:text-white">{stats.pendingVerifications}</span>
            </div>
            {stats.pendingVerifications > 0 && (
              <button onClick={() => onNavigate('tutors')} className="btn-primary mt-3 w-full py-2.5 text-xs">
                {lang === 'en' ? 'Review Pending Tutors' : 'Examiner les tuteurs'}
              </button>
            )}
          </div>
        </div>

        {/* Bookings overview */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('totalBookings')}</h2>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="font-display text-2xl font-bold text-amber-500">{stats.activeBookings}</p>
              <p className="text-xs text-navy-400">{t('activeBookings')}</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-emerald-500">{stats.completedSessions}</p>
              <p className="text-xs text-navy-400">{t('completedSessions')}</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-navy-700 dark:text-navy-200">{stats.totalBookings}</p>
              <p className="text-xs text-navy-400">{t('totalBookings')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, color, onClick }: {
  icon: typeof Users;
  label: string;
  value: number;
  color: 'navy' | 'emerald' | 'amber' | 'red';
  onClick?: () => void;
}) {
  const colors = {
    navy: 'text-navy-600 dark:text-navy-300',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    amber: 'text-amber-600 dark:text-amber-400',
    red: 'text-red-600 dark:text-red-400',
  };

  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`card flex flex-col items-center p-4 text-center ${onClick ? 'cursor-pointer transition-all hover:shadow-card-hover' : ''}`}
    >
      <Icon size={22} className={colors[color]} />
      <p className="mt-2 font-display text-2xl font-bold text-navy-900 dark:text-white">{value}</p>
      <p className="text-[10px] leading-tight text-navy-400">{label}</p>
    </button>
  );
}
