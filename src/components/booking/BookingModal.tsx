import { useState } from 'react';
import { X, Calendar, Clock, Home, Video, User, BookOpen, MapPin, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import type { TutorWithDetails, Student, Subject, TeachingMethod } from '@/lib/types';

interface BookingModalProps {
  tutor: TutorWithDetails;
  students: Student[];
  subjects: Subject[];
  onClose: () => void;
  onSuccess: () => void;
}

export function BookingModal({ tutor, students, subjects, onClose, onSuccess }: BookingModalProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [studentId, setStudentId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [method, setMethod] = useState<TeachingMethod>('home');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState(1);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!profile) {
      setError('Please sign in to book a session.');
      return;
    }
    if (!studentId) {
      setError(t('selectChild'));
      return;
    }
    if (!subjectId) {
      setError(t('selectSubject'));
      return;
    }
    if (!date || !time) {
      setError(t('selectDate') + ' & ' + t('selectTime'));
      return;
    }
    if (method === 'home' && !location.trim()) {
      setError(t('location'));
      return;
    }

    setLoading(true);

    const { data, error: insertError } = await supabase
      .from('bookings')
      .insert({
        parent_id: profile.id,
        tutor_id: tutor.user_id,
        tutor_profile_id: tutor.id,
        student_id: studentId,
        subject_id: subjectId,
        teaching_method: method,
        session_date: date,
        session_time: time,
        duration_hours: duration,
        hourly_rate: tutor.hourly_rate_min,
        city_id: tutor.city_id,
        location_address: method === 'home' ? location : null,
        notes: notes || null,
        status: 'pending',
      })
      .select()
      .maybeSingle();

    if (insertError || !data) {
      setError(insertError?.message ?? t('error'));
      setLoading(false);
      return;
    }

    // Create notification for tutor
    await supabase.from('notifications').insert({
      user_id: tutor.user_id,
      type: 'booking_request',
      title: 'New booking request',
      body: `${profile.full_name} requested a session`,
      data: { booking_id: data.id },
    });

    setSuccess(true);
    setTimeout(() => onSuccess(), 1500);
  };

  const availableSubjects = subjects.filter((s) =>
    tutor.subjects.some((ts) => ts.id === s.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl dark:bg-navy-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {success ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle2 size={36} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
              {lang === 'en' ? 'Booking request sent!' : 'Demande envoyée!'}
            </h3>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'The tutor will review your request shortly.' : 'Le tuteur examinera votre demande.'}
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-navy-100 bg-white px-5 py-4 dark:border-navy-800 dark:bg-navy-900">
              <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">{t('bookSession')}</h2>
              <button onClick={onClose} className="btn-ghost p-1.5">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {/* Student */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                  <User size={14} className="mr-1 inline" /> {t('selectChild')}
                </label>
                {students.length === 0 ? (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-400">
                    {lang === 'en' ? 'Please add a child in your profile first.' : 'Veuillez ajouter un enfant dans votre profil.'}
                  </p>
                ) : (
                  <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="input-field" required>
                    <option value="">—</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({t(s.school_level)})</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Subject */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                  <BookOpen size={14} className="mr-1 inline" /> {t('selectSubject')}
                </label>
                <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input-field" required>
                  <option value="">—</option>
                  {availableSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Session type */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">{t('sessionType')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {tutor.teaching_methods.includes('home') && (
                    <button
                      type="button"
                      onClick={() => setMethod('home')}
                      className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                        method === 'home' ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'
                      }`}
                    >
                      <Home size={18} /> {t('methodHome')}
                    </button>
                  )}
                  {tutor.teaching_methods.includes('online') && (
                    <button
                      type="button"
                      onClick={() => setMethod('online')}
                      className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                        method === 'online' ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'
                      }`}
                    >
                      <Video size={18} /> {t('methodOnline')}
                    </button>
                  )}
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                    <Calendar size={14} className="mr-1 inline" /> {t('selectDate')}
                  </label>
                  <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className="input-field" required />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                    <Clock size={14} className="mr-1 inline" /> {t('selectTime')}
                  </label>
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input-field" required />
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">{t('duration')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setDuration(h)}
                      className={`rounded-xl border-2 py-2.5 text-sm font-semibold transition-all ${
                        duration === h ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              {/* Location for home tutoring */}
              {method === 'home' && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                    <MapPin size={14} className="mr-1 inline" /> {t('location')}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="input-field"
                    placeholder={lang === 'en' ? 'Your home address' : 'Votre adresse'}
                    required
                  />
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">{t('additionalNotes')}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field min-h-[80px] resize-none"
                  placeholder={lang === 'en' ? 'Any specific topics or goals for this session...' : 'Sujets ou objectifs spécifiques...'}
                />
              </div>

              {/* Price summary */}
              <div className="flex items-center justify-between rounded-xl bg-navy-50 px-4 py-3 dark:bg-navy-800/50">
                <span className="text-sm text-navy-500 dark:text-navy-400">{lang === 'en' ? 'Estimated total' : 'Total estimé'}</span>
                <span className="font-display text-lg font-bold text-navy-900 dark:text-white">
                  {(tutor.hourly_rate_min * duration).toLocaleString()} {t('fcfa')}
                </span>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading || students.length === 0} className="btn-primary w-full">
                {loading ? t('loading') : t('submitBooking')}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
