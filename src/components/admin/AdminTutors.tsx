import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock, Eye, Star, MapPin, BookOpen, Award } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { Spinner } from '@/components/ui/Spinner';
import type { TutorWithDetails, VerificationStatus, VerificationDocument, Qualification, SubjectAssessment } from '@/lib/types';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export function AdminTutors() {
  const { t, lang } = useLang();
  const [loading, setLoading] = useState(true);
  const [tutors, setTutors] = useState<TutorWithDetails[]>([]);
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('all');
  const [selectedTutor, setSelectedTutor] = useState<TutorWithDetails | null>(null);
  const [documents, setDocuments] = useState<VerificationDocument[]>([]);
  const [qualifications, setQualifications] = useState<Qualification[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionResult, setActionResult] = useState<{ success: boolean; message: string } | null>(null);
  const [assessments, setAssessments] = useState<SubjectAssessment[]>([]);
  const [confirmAction, setConfirmAction] = useState<{ status: VerificationStatus; label: string } | null>(null);

  useEffect(() => {
    loadTutors();
  }, []);

  const loadTutors = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('tutor_profiles')
      .select(`
        *,
        profile:profiles!user_id(id, full_name, avatar_url, email, phone),
        city:cities(id, name),
        subjects:tutor_subjects(subject:subjects(id, name, name_fr)),
        qualifications:qualifications(degree, institution, year)
      `)
      .order('created_at', { ascending: false });

    if (data) {
      setTutors(
        data.map((t) => ({
          ...t,
          subjects: (t.subjects ?? []).map((s: { subject: { id: string; name: string; name_fr: string | null } }) => s.subject),
          qualifications: t.qualifications ?? [],
        })) as TutorWithDetails[]
      );
    }
    setLoading(false);
  };

  const viewTutor = async (tutor: TutorWithDetails) => {
    setSelectedTutor(tutor);
    const [docsRes, qualRes, assessRes] = await Promise.all([
      supabase.from('verification_documents').select('*').eq('tutor_profile_id', tutor.id).order('created_at'),
      supabase.from('qualifications').select('*').eq('tutor_profile_id', tutor.id).order('created_at'),
      supabase.from('subject_assessments').select('*').eq('tutor_profile_id', tutor.id).order('created_at'),
    ]);
    if (docsRes.data) setDocuments(docsRes.data as VerificationDocument[]);
    if (qualRes.data) setQualifications(qualRes.data as Qualification[]);
    if (assessRes.data) setAssessments(assessRes.data as SubjectAssessment[]);
    setActionResult(null);
  };

  const updateVerification = async (status: VerificationStatus) => {
    if (!selectedTutor) return;
    setActionLoading(true);
    setActionResult(null);

    const { data, error } = await supabase.rpc('approve_tutor', {
      p_tutor_profile_id: selectedTutor.id,
      p_action: status,
      p_reason: null,
    });

    if (error) {
      setActionResult({ success: false, message: error.message });
      setActionLoading(false);
      return;
    }

    const result = data as { success: boolean; error?: string; status?: string };
    if (!result.success) {
      setActionResult({ success: false, message: result.error ?? 'Unknown error' });
      setActionLoading(false);
      return;
    }

    setActionResult({
      success: true,
      message: status === 'approved'
        ? (lang === 'en' ? 'Tutor approved successfully!' : 'Tuteur approuvé avec succès !')
        : status === 'rejected'
          ? (lang === 'en' ? 'Tutor application rejected.' : 'Candidature rejetée.')
          : (lang === 'en' ? 'Tutor moved to under review.' : 'Tuteur en cours de révision.'),
    });
    setActionLoading(false);
    setConfirmAction(null);

    // Reload after a short delay so the admin sees the result
    setTimeout(() => {
      setSelectedTutor(null);
      loadTutors();
    }, 1500);
  };

  const filtered = filter === 'all' ? tutors : tutors.filter((t) => t.verification_status === filter);
  const filters: { val: VerificationStatus | 'all'; label: string }[] = [
    { val: 'all', label: t('all') },
    { val: 'pending', label: t('pending') },
    { val: 'under_review', label: lang === 'en' ? 'Under Review' : 'En cours' },
    { val: 'approved', label: t('verified') },
    { val: 'rejected', label: t('rejected') },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (selectedTutor) {
    return (
      <div className="min-h-screen pb-24">
        <div className="sticky top-0 z-20 glass border-b border-navy-100/50 dark:border-navy-800/50">
          <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
            <button onClick={() => setSelectedTutor(null)} className="btn-ghost p-2 text-sm">
              {t('back')}
            </button>
            <h1 className="font-display text-lg font-bold text-navy-900 dark:text-white">
              {lang === 'en' ? 'Tutor Review' : 'Examen du tuteur'}
            </h1>
          </div>
        </div>

        <div className="mx-auto max-w-md space-y-4 px-4 py-4">
          {/* Tutor info */}
          <div className="card p-5">
            <div className="flex items-center gap-4">
              <Avatar src={selectedTutor.profile?.avatar_url} name={selectedTutor.profile?.full_name} size={64} />
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">{selectedTutor.profile?.full_name}</h2>
                <p className="text-sm text-navy-500 dark:text-navy-400">{(selectedTutor.profile as { email?: string })?.email}</p>
                {(selectedTutor.profile as { phone?: string })?.phone && (
                  <p className="text-sm text-navy-500 dark:text-navy-400">{(selectedTutor.profile as { phone?: string }).phone}</p>
                )}
              </div>
            </div>
            {selectedTutor.bio && (
              <p className="mt-3 text-sm text-navy-600 dark:text-navy-300">{selectedTutor.bio}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-navy-400">
              <span className="flex items-center gap-1"><MapPin size={12} /> {selectedTutor.city?.name ?? '—'}</span>
              <span className="flex items-center gap-1"><Award size={12} /> {selectedTutor.experience_years} {t('yearsExp')}</span>
              {selectedTutor.rating_count > 0 && <StarRating rating={selectedTutor.rating_avg} count={selectedTutor.rating_count} size={12} />}
            </div>
          </div>

          {/* Subjects */}
          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <BookOpen size={18} className="text-gold-500" /> {t('subjects')}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedTutor.subjects.map((s) => (
                <span key={s.id} className="badge badge-navy">
                  {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
                </span>
              ))}
            </div>
          </div>

          {/* Qualifications */}
          {qualifications.length > 0 && (
            <div className="card p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
                <Award size={18} className="text-gold-500" /> {t('qualifications')}
              </h3>
              <div className="mt-3 space-y-2">
                {qualifications.map((q) => (
                  <div key={q.id} className="rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                    <p className="text-sm font-semibold text-navy-900 dark:text-white">{q.degree}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">{q.institution}{q.year ? ` • ${q.year}` : ''}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Documents */}
          {documents.length > 0 && (
            <div className="card p-5">
              <h3 className="font-display text-base font-bold text-navy-900 dark:text-white">
                {lang === 'en' ? 'Verification Documents' : 'Documents'}
              </h3>
              <div className="mt-3 space-y-2">
                {documents.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                    <div>
                      <p className="text-sm font-semibold capitalize text-navy-900 dark:text-white">{d.document_type.replace('_', ' ')}</p>
                      <p className="text-xs text-navy-500">{d.file_name ?? d.file_url}</p>
                    </div>
                    <span className={`badge ${
                      d.status === 'approved' ? 'badge-verified' :
                      d.status === 'rejected' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>{d.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Assessment results */}
          {assessments.length > 0 && (
            <div className="card p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
                <BookOpen size={18} className="text-gold-500" />
                {lang === 'en' ? 'Subject Test Results' : 'Résultats des tests'}
              </h3>
              <div className="mt-3 space-y-2">
                {assessments.map((a) => {
                  const subject = selectedTutor.subjects.find((s) => s.id === a.subject_id);
                  const subjectName = lang === 'fr' && subject?.name_fr ? subject.name_fr : subject?.name ?? '—';
                  return (
                    <div key={a.id} className="flex items-center justify-between rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                      <span className="text-sm font-medium text-navy-700 dark:text-navy-200">{subjectName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-navy-900 dark:text-white">{a.score}/{a.max_score}</span>
                        <span className={`badge ${a.status === 'passed' ? 'badge-verified' : 'bg-red-100 text-red-700'}`}>
                          {a.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action result feedback */}
          {actionResult && (
            <div className={`rounded-xl p-4 text-sm font-semibold ${
              actionResult.success
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
            }`}>
              {actionResult.message}
            </div>
          )}

          {/* Actions */}
          {selectedTutor.verification_status !== 'approved' && (
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmAction({ status: 'approved', label: t('accept') })}
                disabled={actionLoading}
                className="btn-primary flex-1"
              >
                <CheckCircle2 size={18} /> {t('accept')}
              </button>
              <button
                onClick={() => setConfirmAction({ status: 'rejected', label: t('reject') })}
                disabled={actionLoading}
                className="btn-outline flex-1 border-red-200 text-red-600 dark:border-red-800 dark:text-red-400"
              >
                <XCircle size={18} /> {t('reject')}
              </button>
            </div>
          )}

          {actionLoading && (
            <div className="flex items-center justify-center gap-2 text-sm text-navy-400">
              <Spinner size={20} /> {t('loading')}
            </div>
          )}

          {/* Confirmation dialog */}
          <ConfirmDialog
            open={confirmAction !== null}
            title={confirmAction?.label ?? ''}
            message={
              confirmAction?.status === 'approved'
                ? (lang === 'en' ? 'Are you sure you want to approve this tutor? This will give them access to the marketplace.' : 'Êtes-vous sûr de vouloir approuver ce tuteur ?')
                : (lang === 'en' ? 'Are you sure you want to reject this tutor application?' : 'Êtes-vous sûr de vouloir rejeter cette candidature ?')
            }
            confirmLabel={confirmAction?.label ?? ''}
            cancelLabel={t('cancel')}
            danger={confirmAction?.status === 'rejected'}
            onConfirm={() => confirmAction && updateVerification(confirmAction.status)}
            onCancel={() => setConfirmAction(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md">
          <h1 className="font-display text-2xl font-bold text-white">{t('tutors')}</h1>
          <p className="mt-1 text-sm text-navy-300">{tutors.length} {lang === 'en' ? 'total tutors' : 'tuteurs'}</p>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        <div className="mb-4 flex gap-2 overflow-x-auto scrollbar-hide">
          {filters.map((f) => (
            <button
              key={f.val}
              onClick={() => setFilter(f.val)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                filter === f.val
                  ? 'bg-navy-800 text-white dark:bg-navy-700'
                  : 'bg-navy-100 text-navy-500 dark:bg-navy-800 dark:text-navy-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Star size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'No tutors found' : 'Aucun tuteur'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((tutor) => (
              <button
                key={tutor.id}
                onClick={() => viewTutor(tutor)}
                className="card flex w-full items-center gap-3 p-4 text-left transition-all hover:shadow-card-hover"
              >
                <Avatar src={tutor.profile?.avatar_url} name={tutor.profile?.full_name} size={48} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-sm font-bold text-navy-900 dark:text-white">
                    {tutor.profile?.full_name}
                  </h3>
                  <p className="text-xs text-navy-500 dark:text-navy-400">
                    {tutor.subjects.length} {t('subjects')} • {tutor.city?.name ?? '—'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className={`badge ${
                      tutor.verification_status === 'approved' ? 'badge-verified' :
                      tutor.verification_status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                    }`}>
                      {tutor.verification_status === 'approved' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      {tutor.verification_status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <Eye size={18} className="text-navy-300" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
