import { useState } from 'react';
import { X, FileWarning, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';

interface ReportProblemModalProps {
  onClose: () => void;
}

export function ReportProblemModal({ onClose }: ReportProblemModalProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [type, setType] = useState<'complaint' | 'incident' | 'other'>('complaint');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLoading(true);

    const { error } = await supabase.from('reports').insert({
      reporter_id: profile.id,
      type,
      subject,
      description,
      status: 'open',
    });

    if (!error) {
      setSuccess(true);
      setTimeout(onClose, 1500);
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-navy-900 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        {success ? (
          <div className="flex flex-col items-center py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <Send size={28} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
              {lang === 'en' ? 'Report submitted' : 'Signalement envoyé'}
            </h3>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'We will review it and get back to you.' : 'Nous l\'examinerons et reviendrons vers vous.'}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900 dark:text-white">
                <FileWarning size={20} className="text-amber-500" />
                {t('reportProblem')}
              </h2>
              <button onClick={onClose} className="btn-ghost p-1.5"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                  {lang === 'en' ? 'Type' : 'Type'}
                </label>
                <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="input-field">
                  <option value="complaint">{lang === 'en' ? 'Complaint' : 'Plainte'}</option>
                  <option value="incident">{lang === 'en' ? 'Incident' : 'Incident'}</option>
                  <option value="other">{lang === 'en' ? 'Other' : 'Autre'}</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">{t('subject')}</label>
                <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="input-field" required />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-700 dark:text-navy-200">
                  {lang === 'en' ? 'Description' : 'Description'}
                </label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input-field min-h-[100px] resize-none" required />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? t('loading') : lang === 'en' ? 'Submit Report' : 'Envoyer'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
