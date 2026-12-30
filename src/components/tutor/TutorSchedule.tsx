import { useEffect, useState } from 'react';
import { Clock, Calendar, MapPin, Home, Video, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';
import type { BookingWithDetails } from '@/lib/types';

export function TutorSchedule() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSchedule();
  }, [profile]);

  const loadSchedule = async () => {
    if (!profile) return;
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('bookings')
      .select(`
        *,
        parent:profiles!parent_id(id, full_name, avatar_url, phone),
        student:students(id, name, school_level),
        subject:subjects(id, name, name_fr),
        city:cities(id, name)
      `)
      .eq('tutor_id', profile.id)
      .in('status', ['accepted', 'completed'])
      .gte('session_date', today)
      .order('session_date', { ascending: true })
      .order('session_time', { ascending: true });

    if (data) setBookings(data as BookingWithDetails[]);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  // Group by date
  const grouped = bookings.reduce<Record<string, BookingWithDetails[]>>((acc, b) => {
    if (!acc[b.session_date]) acc[b.session_date] = [];
    acc[b.session_date].push(b);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort();

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-2xl font-bold text-white">{t('schedule')}</h1>
          <p className="mt-1 text-sm text-navy-300">
            {lang === 'en' ? 'Your upcoming teaching sessions' : 'Vos séances à venir'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        {sortedDates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Calendar size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'No scheduled sessions' : 'Aucune séance planifiée'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedDates.map((date) => (
              <div key={date}>
                <div className="mb-2 flex items-center gap-2">
                  <Calendar size={16} className="text-gold-500" />
                  <h2 className="font-display text-sm font-bold text-navy-900 dark:text-white">
                    {new Date(date + 'T00:00:00').toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </h2>
                </div>
                <div className="space-y-2">
                  {grouped[date].map((b) => (
                    <div key={b.id} className="card flex items-center gap-3 p-4">
                      <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-navy-100 dark:bg-navy-800">
                        <Clock size={16} className="text-navy-500" />
                        <span className="mt-0.5 text-xs font-bold text-navy-700 dark:text-navy-200">{b.session_time.slice(0, 5)}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{b.parent?.full_name}</p>
                          {b.status === 'completed' && <CheckCircle2 size={16} className="text-emerald-500" />}
                        </div>
                        <p className="text-xs text-navy-500 dark:text-navy-400">
                          {b.student?.name} • {lang === 'fr' && b.subject?.name_fr ? b.subject.name_fr : b.subject?.name}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-navy-400">
                          <span className="flex items-center gap-1">
                            {b.teaching_method === 'home' ? <Home size={12} /> : <Video size={12} />}
                            {b.teaching_method === 'home' ? t('methodHome') : t('methodOnline')}
                          </span>
                          {b.location_address && (
                            <span className="flex items-center gap-1"><MapPin size={12} /> {b.location_address}</span>
                          )}
                          <span>{b.duration_hours}h</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
