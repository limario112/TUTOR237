import { useState, useEffect } from 'react';
import {
  ArrowLeft, MapPin, Globe, Home, Video, GraduationCap, Award,
  Star, Clock, ShieldCheck, BookOpen, X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { VerificationBadge } from '@/components/ui/Badges';
import { Spinner } from '@/components/ui/Spinner';
import { BookingModal } from '@/components/booking/BookingModal';
import type { TutorWithDetails, ReviewWithDetails, Student, Subject } from '@/lib/types';

interface TutorProfileProps {
  tutorProfileId: string;
  onBack: () => void;
}

export function TutorProfile({ tutorProfileId, onBack }: TutorProfileProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [tutor, setTutor] = useState<TutorWithDetails | null>(null);
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);

  useEffect(() => {
    loadTutor();
  }, [tutorProfileId]);

  useEffect(() => {
    if (profile?.role === 'parent') {
      loadStudents();
    }
  }, [profile]);

  const loadTutor = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('tutor_profiles')
      .select(`
        *,
        profile:profiles!user_id(id, full_name, avatar_url),
        city:cities(id, name),
        subjects:tutor_subjects(subject:subjects(id, name, name_fr)),
        qualifications:qualifications(degree, institution, year, description)
      `)
      .eq('id', tutorProfileId)
      .maybeSingle();

    if (error || !data) {
      console.error('Error loading tutor:', error);
      setLoading(false);
      return;
    }

    const tutorData = {
      ...data,
      subjects: (data.subjects ?? []).map((s: { subject: Subject }) => s.subject),
      qualifications: data.qualifications ?? [],
    } as TutorWithDetails;
    setTutor(tutorData);

    // Load reviews
    const { data: reviewData } = await supabase
      .from('reviews')
      .select(`
        *,
        parent:profiles!parent_id(id, full_name, avatar_url)
      `)
      .eq('tutor_profile_id', tutorProfileId)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(10);

    if (reviewData) setReviews(reviewData as ReviewWithDetails[]);

    // Load all subjects for booking
    const { data: subjData } = await supabase
      .from('subjects')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (subjData) setSubjects(subjData);

    setLoading(false);
  };

  const loadStudents = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('students')
      .select('*')
      .eq('parent_id', profile.id)
      .order('created_at');
    if (data) setStudents(data as Student[]);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (!tutor) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
        <p className="text-navy-500">{t('error')}</p>
        <button onClick={onBack} className="btn-outline">{t('back')}</button>
      </div>
    );
  }

  const canBook = profile?.role === 'parent';

  return (
    <div className="min-h-screen pb-24">
      {/* Header with gradient */}
      <div className="relative bg-gradient-to-br from-navy-900 to-navy-950 px-4 pb-20 pt-4">
        <button onClick={onBack} className="btn-ghost mb-4 p-2 text-white hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/10 blur-3xl" />
      </div>

      {/* Profile card */}
      <div className="relative -mt-16 mx-auto max-w-2xl px-4">
        <div className="card p-6 animate-slide-up">
          <div className="flex flex-col items-center text-center sm:flex-row sm:text-left">
            <Avatar
              src={tutor.profile?.avatar_url}
              name={tutor.profile?.full_name}
              size={96}
              className="ring-4 ring-white dark:ring-navy-900 shadow-lg -mt-16 sm:-mt-12"
            />
            <div className="mt-4 flex-1 sm:mt-0 sm:pl-5">
              <h1 className="font-display text-xl font-bold text-navy-900 dark:text-white">
                {tutor.profile?.full_name}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <VerificationBadge status={tutor.verification_status} size="md" />
                <span className="flex items-center gap-1 text-xs text-navy-400 dark:text-navy-500">
                  <MapPin size={12} />
                  {tutor.city?.name ?? 'Douala'}
                </span>
              </div>
              {tutor.rating_count > 0 && (
                <div className="mt-2 flex items-center justify-center sm:justify-start">
                  <StarRating rating={tutor.rating_avg} count={tutor.rating_count} showNumber size={16} />
                </div>
              )}
            </div>
          </div>

          {/* Quick stats */}
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-navy-100 pt-6 dark:border-navy-800">
            <div className="text-center">
              <div className="flex items-center justify-center text-navy-400">
                <Clock size={16} />
              </div>
              <p className="mt-1 font-display text-lg font-bold text-navy-900 dark:text-white">
                {tutor.experience_years}
              </p>
              <p className="text-xs text-navy-400">{t('yearsExp')}</p>
            </div>
            <div className="text-center border-x border-navy-100 dark:border-navy-800">
              <div className="flex items-center justify-center text-navy-400">
                <GraduationCap size={16} />
              </div>
              <p className="mt-1 font-display text-lg font-bold text-navy-900 dark:text-white">
                {tutor.subjects.length}
              </p>
              <p className="text-xs text-navy-400">{t('subjects')}</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center text-navy-400">
                <ShieldCheck size={16} />
              </div>
              <p className="mt-1 font-display text-lg font-bold text-navy-900 dark:text-white">
                {tutor.completed_sessions}
              </p>
              <p className="text-xs text-navy-400">{t('completedSessions')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content sections */}
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
        {/* About */}
        {tutor.bio && (
          <div className="card p-5">
            <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('about')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-navy-600 dark:text-navy-300">{tutor.bio}</p>
          </div>
        )}

        {/* Subjects */}
        {tutor.subjects.length > 0 && (
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <BookOpen size={18} className="text-gold-500" />
              {t('subjects')}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {tutor.subjects.map((s) => (
                <span key={s.id} className="badge badge-navy py-1.5">
                  {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Teaching info */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">
            {t('teachingMethod')} & {t('languages')}
          </h2>
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              {tutor.teaching_methods.includes('home') && (
                <span className="flex items-center gap-1.5 rounded-lg bg-navy-50 px-3 py-2 text-sm font-medium text-navy-700 dark:bg-navy-800 dark:text-navy-200">
                  <Home size={16} /> {t('homeTutoring')}
                </span>
              )}
              {tutor.teaching_methods.includes('online') && (
                <span className="flex items-center gap-1.5 rounded-lg bg-navy-50 px-3 py-2 text-sm font-medium text-navy-700 dark:bg-navy-800 dark:text-navy-200">
                  <Video size={16} /> {t('onlineTutoring')}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {tutor.teaching_languages.includes('en') && (
                <span className="flex items-center gap-1.5 rounded-lg bg-gold-50 px-3 py-2 text-sm font-medium text-gold-700 dark:bg-gold-900/20 dark:text-gold-400">
                  <Globe size={16} /> {t('english')}
                </span>
              )}
              {tutor.teaching_languages.includes('fr') && (
                <span className="flex items-center gap-1.5 rounded-lg bg-gold-50 px-3 py-2 text-sm font-medium text-gold-700 dark:bg-gold-900/20 dark:text-gold-400">
                  <Globe size={16} /> {t('french')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Qualifications */}
        {tutor.qualifications.length > 0 && (
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <Award size={18} className="text-gold-500" />
              {t('qualifications')}
            </h2>
            <div className="mt-3 space-y-3">
              {tutor.qualifications.map((q, i) => (
                <div key={i} className="flex items-start gap-3 border-l-2 border-gold-200 pl-3 dark:border-gold-700">
                  <div>
                    <p className="font-semibold text-sm text-navy-800 dark:text-navy-100">{q.degree}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">{q.institution}{q.year ? ` • ${q.year}` : ''}</p>
                    {q.description && <p className="mt-1 text-xs text-navy-400">{q.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Service area & price */}
        <div className="card p-5">
          <div className="grid grid-cols-2 gap-4">
            {tutor.service_area && (
              <div>
                <p className="text-xs font-semibold text-navy-400">{t('serviceArea')}</p>
                <p className="mt-1 text-sm text-navy-700 dark:text-navy-200">{tutor.service_area}</p>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-navy-400">{t('hourlyRate')}</p>
              <p className="mt-1 font-display text-lg font-bold text-navy-900 dark:text-white">
                {tutor.hourly_rate_min.toLocaleString()}-{tutor.hourly_rate_max.toLocaleString()}
                <span className="text-xs font-normal text-navy-400"> {t('fcfa')} {t('perHour')}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
            <Star size={18} className="text-gold-500" />
            {t('reviewsAndRatings')}
            {tutor.rating_count > 0 && (
              <span className="text-sm font-normal text-navy-400">({tutor.rating_count})</span>
            )}
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-navy-400">{t('noReviews')}</p>
          ) : (
            <div className="mt-4 space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="border-l-2 border-navy-100 pl-4 dark:border-navy-800">
                  <div className="flex items-center gap-2">
                    <Avatar src={review.parent?.avatar_url} name={review.parent?.full_name} size={32} />
                    <div>
                      <p className="text-sm font-semibold text-navy-800 dark:text-navy-100">
                        {review.parent?.full_name}
                      </p>
                      <StarRating rating={review.rating} size={12} />
                    </div>
                  </div>
                  {review.comment && (
                    <p className="mt-2 text-sm text-navy-600 dark:text-navy-300">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Book button */}
      {canBook && (
        <div className="fixed bottom-0 left-0 right-0 z-20 glass border-t border-navy-100/80 dark:border-navy-800/80 px-4 py-3">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div>
              <p className="text-xs text-navy-400">{t('hourlyRate')}</p>
              <p className="font-display text-lg font-bold text-navy-900 dark:text-white">
                {tutor.hourly_rate_min.toLocaleString()} {t('fcfa')}
              </p>
            </div>
            <button onClick={() => setShowBooking(true)} className="btn-primary flex-1 max-w-[200px]">
              {t('bookSession')}
            </button>
          </div>
        </div>
      )}

      {/* Booking modal */}
      {showBooking && tutor && (
        <BookingModal
          tutor={tutor}
          students={students}
          subjects={subjects}
          onClose={() => setShowBooking(false)}
          onSuccess={() => {
            setShowBooking(false);
            onBack();
          }}
        />
      )}
    </div>
  );
}
