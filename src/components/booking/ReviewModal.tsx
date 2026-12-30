import { useState } from 'react';
import { Star, X, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';
import type { BookingWithDetails } from '@/lib/types';

interface ReviewModalProps {
  booking: BookingWithDetails;
  onClose: () => void;
  onSubmitted: () => void;
}

export function ReviewModal({ booking, onClose, onSubmitted }: ReviewModalProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tutorProfileId = booking.tutor_profile_id ?? booking.tutor_id;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);
    setError(null);

    const { error: err } = await supabase.from('reviews').insert({
      tutor_profile_id: tutorProfileId,
      parent_id: profile.id,
      booking_id: booking.id,
      rating,
      comment: comment.trim() || null,
      is_public: true,
    });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    const { data: tp } = await supabase
      .from('tutor_profiles')
      .select('rating_sum, rating_count')
      .eq('id', tutorProfileId)
      .maybeSingle();

    if (tp) {
      const newCount = (tp.rating_count ?? 0) + 1;
      const newSum = (tp.rating_sum ?? 0) + rating;
      await supabase
        .from('tutor_profiles')
        .update({
          rating_sum: newSum,
          rating_count: newCount,
          rating_avg: newSum / newCount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', tutorProfileId);
    }

    setLoading(false);
    onSubmitted();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-navy-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            {lang === 'en' ? 'Rate Your Experience' : 'Évaluez votre expérience'}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X size={20} /></button>
        </div>

        <div className="mb-4 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
          <p className="text-xs text-navy-400">{lang === 'en' ? 'Session with' : 'Séance avec'}</p>
          <p className="text-sm font-bold text-navy-900 dark:text-white">
            {profile?.role === 'tutor' ? booking.parent?.full_name : booking.tutor?.full_name}
          </p>
          <p className="text-xs text-navy-500 dark:text-navy-400">
            {booking.subject?.name} • {booking.session_date}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center">
            <p className="mb-2 text-sm font-semibold text-navy-700 dark:text-navy-200">
              {lang === 'en' ? 'How was it?' : 'Comment était-ce ?'}
            </p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110 active:scale-95"
                >
                  <Star
                    size={36}
                    className={(hoverRating || rating) >= star ? 'fill-gold-400 text-gold-400' : 'text-navy-200 dark:text-navy-700'}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-400">
              {lang === 'en' ? 'Comment (optional)' : 'Commentaire (optionnel)'}
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="input-field min-h-[80px] resize-none"
              placeholder={lang === 'en' ? 'Share your experience...' : 'Partagez votre expérience...'}
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Spinner size={18} /> : <><Send size={16} /> {t('submit')}</>}
          </button>
        </form>
      </div>
    </div>
  );
}
