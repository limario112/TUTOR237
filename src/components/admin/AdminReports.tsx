import { useEffect, useState } from 'react';
import { FileWarning, Eye, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';
import type { Report } from '@/lib/types';

export function AdminReports() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [reports, setReports] = useState<(Report & { reporter: { full_name: string; avatar_url: string | null } })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<(Report & { reporter: { full_name: string; avatar_url: string | null } }) | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('reports')
      .select(`*, reporter:profiles!reporter_id(full_name, avatar_url)`)
      .order('created_at', { ascending: false });
    if (data) setReports(data as (Report & { reporter: { full_name: string; avatar_url: string | null } })[]);
    setLoading(false);
  };

  const updateStatus = async (status: Report['status']) => {
    if (!selected || !profile) return;
    setActionLoading(true);
    await supabase
      .from('reports')
      .update({ status, admin_notes: adminNotes || null, updated_at: new Date().toISOString() })
      .eq('id', selected.id);

    await supabase.from('audit_logs').insert({
      admin_id: profile.id,
      action: `report_${status}`,
      target_type: 'report',
      target_id: selected.id,
    });

    setActionLoading(false);
    setSelected(null);
    setAdminNotes('');
    loadReports();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (selected) {
    return (
      <div className="min-h-screen pb-24">
        <div className="sticky top-0 z-20 glass border-b border-navy-100/50 dark:border-navy-800/50">
          <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
            <button onClick={() => setSelected(null)} className="btn-ghost p-2 text-sm">{t('back')}</button>
            <h1 className="font-display text-lg font-bold text-navy-900 dark:text-white">{t('reports')}</h1>
          </div>
        </div>
        <div className="mx-auto max-w-md space-y-4 px-4 py-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <Avatar src={selected.reporter?.avatar_url} name={selected.reporter?.full_name} size={40} />
              <div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white">{selected.reporter?.full_name}</p>
                <p className="text-xs text-navy-400">{new Date(selected.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="mt-4">
              <span className="badge bg-amber-100 text-amber-700 capitalize dark:bg-amber-900/40 dark:text-amber-300">{selected.type}</span>
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-navy-900 dark:text-white">{selected.subject}</h3>
            <p className="mt-2 text-sm text-navy-600 dark:text-navy-300">{selected.description}</p>
          </div>

          <div className="card p-5">
            <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">{lang === 'en' ? 'Admin Notes' : 'Notes admin'}</h3>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="input-field mt-3 min-h-[80px] resize-none"
              placeholder={lang === 'en' ? 'Add resolution notes...' : 'Notes de résolution...'}
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => updateStatus('resolved')} disabled={actionLoading} className="btn-primary py-2.5 text-xs">
                <CheckCircle2 size={16} /> {lang === 'en' ? 'Resolve' : 'Résoudre'}
              </button>
              <button onClick={() => updateStatus('dismissed')} disabled={actionLoading} className="btn-outline py-2.5 text-xs">
                <X size={16} /> {lang === 'en' ? 'Dismiss' : 'Rejeter'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-2xl font-bold text-white">{t('reports')}</h1>
          <p className="mt-1 text-sm text-navy-300">{reports.length} {lang === 'en' ? 'total reports' : 'signalements'}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <FileWarning size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'No reports' : 'Aucun signalement'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <button
                key={r.id}
                onClick={() => { setSelected(r); setAdminNotes(r.admin_notes ?? ''); }}
                className="card flex w-full items-start gap-3 p-4 text-left transition-all hover:shadow-card-hover"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  r.status === 'resolved' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' :
                  r.status === 'dismissed' ? 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400' :
                  'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                }`}>
                  {r.status === 'open' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{r.subject}</p>
                    <span className={`badge shrink-0 capitalize ${
                      r.status === 'resolved' ? 'badge-verified' :
                      r.status === 'dismissed' ? 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                    }`}>{r.status.replace('_', ' ')}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-navy-500 dark:text-navy-400">{r.description}</p>
                  <p className="mt-1 text-xs text-navy-400">{r.type} • {r.reporter?.full_name}</p>
                </div>
                <Eye size={16} className="mt-1 shrink-0 text-navy-300" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
