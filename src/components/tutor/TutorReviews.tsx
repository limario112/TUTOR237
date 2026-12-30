import { useEffect, useState } from 'react';
import { Star, MessageSquare, Quote } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { Spinner } from '@/components/ui/Spinner';
import type { ReviewWithDetails } from '@/lib/types';

export function TutorReviews() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReviews();
  }, [profile]);

  const loadReviews = async () => {
    if (!profile) return;
    setLoading(true);

    const { data: tp } = await supabase
      .from('tutor_profiles')
      .select('id, rating_avg, rating_count')
      .eq('user_id', profile.id)
      .maybeSingle();

    if (tp) {
      setAvgRating(tp.rating_avg);
      const { data } = await supabase
        .from('reviews')
        .select(`*, parent:profiles!parent_id(id, full_name, avatar_url)`)
        .eq('tutor_profile_id', tp.id)
        .eq('is_public', true)
        .order('created_at', { ascending: false });
      if (data) setReviews(data as ReviewWithDetails[]);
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

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-2xl font-bold text-white">{t('reviews')}</h1>
          <div className="mt-2 flex items-center gap-3">
            <StarRating rating={avgRating} size={20} showNumber />
            <span className="text-sm text-navy-300">{reviews.length} {lang === 'en' ? 'reviews' : 'avis'}</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <MessageSquare size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">{t('noReviews')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <Avatar src={r.parent?.avatar_url} name={r.parent?.full_name} size={40} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-navy-900 dark:text-white">{r.parent?.full_name}</p>
                    <StarRating rating={r.rating} size={14} />
                  </div>
                  <Quote size={20} className="text-navy-200 dark:text-navy-700" />
                </div>
                {r.comment && (
                  <p className="mt-3 text-sm leading-relaxed text-navy-600 dark:text-navy-300">{r.comment}</p>
                )}
                <p className="mt-2 text-xs text-navy-400">
                  {new Date(r.created_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
