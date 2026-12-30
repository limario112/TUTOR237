import { useState, useEffect } from 'react';
import { User, Plus, X, Edit2, Trash2, Moon, Sun, Globe, LogOut, HelpCircle, FileWarning, ShieldCheck, MessageCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Avatar } from '@/components/ui/Avatar';
import { Spinner } from '@/components/ui/Spinner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { updateProfile } from '@/lib/auth-helpers';
import type { Student, SchoolLevel } from '@/lib/types';

interface ProfileScreenProps {
  onReportProblem: () => void;
}

export function ProfileScreen({ onReportProblem }: ProfileScreenProps) {
  const { profile, signOut, refreshProfile } = useAuth();
  const { t, lang, setLang } = useLang();
  const { mode: themeMode, toggle: toggleTheme } = useTheme();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  useEffect(() => {
    if (profile?.role === 'parent') loadStudents();
    else setLoading(false);
  }, [profile]);

  const loadStudents = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('students')
      .select('*')
      .eq('parent_id', profile.id)
      .order('created_at');
    if (data) setStudents(data as Student[]);
    setLoading(false);
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSavingProfile(true);
    setSaveError(null);
    const result = await updateProfile(profile.id, { full_name: fullName, phone });
    if (result === null) {
      setSaveError(lang === 'en' ? 'Could not save changes. Please try again.' : 'Impossible d\u2019enregistrer. R\u00e9essayez.');
    } else {
      await refreshProfile();
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2000);
    }
    setSavingProfile(false);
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
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-20">
        <div className="mx-auto max-w-md flex flex-col items-center">
          <Avatar src={profile?.avatar_url} name={profile?.full_name} size={80} className="ring-4 ring-white/10" />
          <h1 className="mt-3 font-display text-xl font-bold text-white">{profile?.full_name}</h1>
          <p className="text-sm text-navy-300">{profile?.email}</p>
          <span className="mt-2 badge badge-gold capitalize">{profile?.role}</span>
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 -mt-14 space-y-4">
        {/* Account info */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('profile')}</h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-400">{t('fullName')}</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field py-2.5" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-400">{t('phone')}</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field py-2.5" />
            </div>
            <button onClick={handleSaveProfile} disabled={savingProfile} className="btn-primary w-full">
              {savingProfile ? t('loading') : profileSaved ? '✓ ' + t('saveChanges') : t('saveChanges')}
            </button>
            {saveError && (
              <p className="mt-2 text-xs text-red-500">{saveError}</p>
            )}
          </div>
        </div>

        {/* Children management (parents only) */}
        {profile?.role === 'parent' && (
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('myChildren')}</h2>
              <button onClick={() => { setEditingStudent(null); setShowAddStudent(true); }} className="btn-ghost p-1.5 text-gold-600 dark:text-gold-400">
                <Plus size={20} />
              </button>
            </div>
            {students.length === 0 ? (
              <p className="mt-3 text-sm text-navy-400">
                {lang === 'en' ? 'No children added yet.' : 'Aucun enfant ajouté.'}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {students.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-200 dark:bg-navy-700">
                      <User size={18} className="text-navy-600 dark:text-navy-200" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-navy-900 dark:text-white">{s.name}</p>
                      <p className="text-xs text-navy-500 dark:text-navy-400">{t(s.school_level)}{s.school_name ? ` • ${s.school_name}` : ''}</p>
                    </div>
                    <button onClick={() => { setEditingStudent(s); setShowAddStudent(true); }} className="btn-ghost p-1.5">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => setStudentToDelete(s)} className="btn-ghost p-1.5 text-red-500">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Preferences */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('settings')}</h2>
          <div className="mt-4 space-y-1">
            <button onClick={toggleTheme} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm transition-colors hover:bg-navy-50 dark:hover:bg-navy-800">
              <span className="flex items-center gap-3 text-navy-700 dark:text-navy-200">
                {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                {themeMode === 'light' ? t('darkMode') : t('lightMode')}
              </span>
              <span className="text-xs text-navy-400 capitalize">{themeMode}</span>
            </button>
            <button onClick={() => setLang(lang === 'en' ? 'fr' : 'en')} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm transition-colors hover:bg-navy-50 dark:hover:bg-navy-800">
              <span className="flex items-center gap-3 text-navy-700 dark:text-navy-200">
                <Globe size={18} />
                {t('language')}
              </span>
              <span className="text-xs font-semibold text-navy-400 uppercase">{lang}</span>
            </button>
          </div>
        </div>

        {/* Support */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('contactSupport')}</h2>
          <div className="mt-3 space-y-1">
            <button onClick={onReportProblem} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors hover:bg-navy-50 dark:hover:bg-navy-800">
              <FileWarning size={18} className="text-amber-500" />
              <span className="text-navy-700 dark:text-navy-200">{t('reportProblem')}</span>
            </button>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm">
              <ShieldCheck size={18} className="text-emerald-500" />
              <span className="text-navy-700 dark:text-navy-200">{lang === 'en' ? 'Privacy & Safety' : 'Confidentialité & Sécurité'}</span>
            </div>
            <a
              href="https://chat.whatsapp.com/FDe0nEaj3JQLsrQNEUpgpq?s=cl&p=a&mlu=4&ilr=4"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors hover:bg-navy-50 dark:hover:bg-navy-800"
            >
              <MessageCircle size={18} className="text-emerald-500" />
              <span className="text-navy-700 dark:text-navy-200">{lang === 'en' ? 'Join WhatsApp Group' : 'Rejoindre le groupe WhatsApp'}</span>
            </a>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm">
              <HelpCircle size={18} className="text-navy-400" />
              <span className="text-navy-700 dark:text-navy-200">{lang === 'en' ? 'Help Center' : "Centre d'aide"}</span>
            </div>
          </div>
        </div>

        {/* Sign out */}
        <button onClick={signOut} className="btn-outline w-full border-red-200 text-red-600 dark:border-red-800 dark:text-red-400">
          <LogOut size={18} />
          {t('signOut')}
        </button>

        <p className="pt-4 text-center text-xs text-navy-300 dark:text-navy-600">
          TUTOR237 v1.0 • {t('slogan')}
        </p>
      </div>

      {/* Add/Edit student modal */}
      {showAddStudent && profile && (
        <StudentModal
          student={editingStudent}
          parentId={profile.id}
          onClose={() => setShowAddStudent(false)}
          onSaved={() => { setShowAddStudent(false); loadStudents(); }}
        />
      )}

      {/* Delete student confirm */}
      <ConfirmDialog
        open={studentToDelete !== null}
        title={t('delete')}
        message={t('deleteStudentConfirm')}
        confirmLabel={t('yesDelete')}
        cancelLabel={t('cancel')}
        danger
        onConfirm={async () => {
          if (studentToDelete) {
            await supabase.from('students').delete().eq('id', studentToDelete.id);
            setStudentToDelete(null);
            loadStudents();
          }
        }}
        onCancel={() => setStudentToDelete(null)}
      />
    </div>
  );
}

interface StudentModalProps {
  student: Student | null;
  parentId: string;
  onClose: () => void;
  onSaved: () => void;
}

function StudentModal({ student, parentId, onClose, onSaved }: StudentModalProps) {
  const { t } = useLang();
  const [name, setName] = useState(student?.name ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(student?.date_of_birth ?? '');
  const [level, setLevel] = useState<SchoolLevel>(student?.school_level ?? 'primary');
  const [school, setSchool] = useState(student?.school_name ?? '');
  const [notes, setNotes] = useState(student?.notes ?? '');
  const [loading, setLoading] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      parent_id: parentId,
      name,
      date_of_birth: dateOfBirth || null,
      school_level: level,
      school_name: school || null,
      notes: notes || null,
    };

    if (student) {
      await supabase.from('students').update(payload).eq('id', student.id);
    } else {
      await supabase.from('students').insert(payload);
    }

    setLoading(false);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-navy-900 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            {student ? t('edit') : t('addChild')}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5"><X size={20} /></button>
        </div>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-400">{t('childName')}</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-400">{t('dateOfBirth')}</label>
            <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-400">{t('level')}</label>
            <select value={level} onChange={(e) => setLevel(e.target.value as SchoolLevel)} className="input-field">
              <option value="nursery">{t('nursery')}</option>
              <option value="primary">{t('primary')}</option>
              <option value="secondary">{t('secondary')}</option>
              <option value="university">{t('university')}</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-400">{t('school')}</label>
            <input type="text" value={school} onChange={(e) => setSchool(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-400">{t('additionalNotes')}</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="input-field min-h-[60px] resize-none" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? t('loading') : t('save')}
          </button>
        </form>
      </div>
    </div>
  );
}
