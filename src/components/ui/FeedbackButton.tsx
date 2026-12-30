import { useState } from 'react';
import { MessageSquare, X, Send, Star, MessageCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';

export function FeedbackButton() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<'general' | 'bug' | 'feature' | 'praise'>('general');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from('reports').insert({
      reporter_id: profile?.id ?? null,
      type: 'other',
      subject: `Feedback: ${category} (${rating}/5 stars)`,
      description: message,
      status: 'open',
    });

    if (!error) {
      setSuccess(true);
      setTimeout(() => {
        setOpen(false);
        setSuccess(false);
        setRating(0);
        setMessage('');
        setCategory('general');
      }, 1500);
    }
    setLoading(false);
  };

  const categories = [
    { val: 'general', label: lang === 'en' ? 'General' : 'Général' },
    { val: 'bug', label: lang === 'en' ? 'Bug Report' : 'Bug' },
    { val: 'feature', label: lang === 'en' ? 'Feature Request' : 'Suggestion' },
    { val: 'praise', label: lang === 'en' ? 'Praise' : 'Compliment' },
  ] as const;

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-gold-400 text-navy-950 shadow-lg transition-all hover:bg-gold-500 hover:shadow-glow active:scale-90 sm:bottom-6"
        aria-label="Feedback"
      >
        <MessageSquare size={22} />
        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy-800 text-[8px] font-bold text-gold-400">
          !
        </span>
      </button>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-navy-900 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            {success ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                  <Send size={28} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
                  {lang === 'en' ? 'Thank you!' : 'Merci!'}
                </h3>
                <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                  {lang === 'en' ? 'Your feedback has been received.' : 'Votre feedback a été reçu.'}
                </p>
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900 dark:text-white">
                    <MessageSquare size={20} className="text-gold-500" />
                    {lang === 'en' ? 'Send Feedback' : 'Envoyer un feedback'}
                  </h2>
                  <button onClick={() => setOpen(false)} className="btn-ghost p-1.5">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Category */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                      {lang === 'en' ? 'Category' : 'Catégorie'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {categories.map((c) => (
                        <button
                          key={c.val}
                          type="button"
                          onClick={() => setCategory(c.val)}
                          className={`rounded-lg border-2 py-2 text-xs font-semibold transition-all ${
                            category === c.val
                              ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800'
                              : 'border-navy-200 text-navy-500 dark:border-navy-700'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rating */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                      {lang === 'en' ? 'How do you rate TUTOR237?' : 'Comment notez-vous TUTOR237?'}
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRating(s)}
                          className="transition-transform active:scale-90"
                        >
                          <Star
                            size={28}
                            className={s <= rating ? 'fill-gold-400 text-gold-400' : 'fill-none text-navy-200 dark:text-navy-700'}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                      {lang === 'en' ? 'Your feedback' : 'Votre feedback'}
                    </label>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="input-field min-h-[100px] resize-none"
                      placeholder={lang === 'en' ? 'Tell us what you think...' : 'Dites-nous ce que vous pensez...'}
                      required
                    />
                  </div>

                  {/* WhatsApp link */}
                  <a
                    href="https://chat.whatsapp.com/FDe0nEaj3JQLsrQNEUpgpq?s=cl&p=a&mlu=4&ilr=4"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
                  >
                    <MessageCircle size={16} />
                    {lang === 'en' ? 'Join our WhatsApp community' : 'Rejoindre la communauté WhatsApp'}
                  </a>

                  <button type="submit" disabled={loading} className="btn-primary w-full">
                    {loading ? t('loading') : lang === 'en' ? 'Submit Feedback' : 'Envoyer'}
                    {!loading && <Send size={16} />}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}


