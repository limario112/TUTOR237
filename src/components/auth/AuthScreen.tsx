import { useState } from 'react';
import { Mail, Lock, User, Phone, ArrowLeft, ArrowRight, GraduationCap, Heart, Moon, Sun, Globe, Check, FileText, IdCard, Camera, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { createProfile } from '@/lib/auth-helpers';
import { useLang } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole, Language, Subject } from '@/lib/types';
import { Logo } from '@/components/ui/Logo';
import { Spinner } from '@/components/ui/Spinner';
import { FileUploadField } from '@/components/ui/FileUploadField';
import { SubjectTest } from '@/components/auth/SubjectTest';

interface AuthScreenProps {
  mode: 'signin' | 'signup';
  onToggleMode: () => void;
  onBack: () => void;
}

type SignupStep = 'account' | 'documents' | 'subjects' | 'test';

export function AuthScreen({ mode, onToggleMode, onBack }: AuthScreenProps) {
  const { t, lang, setLang } = useLang();
  const { mode: themeMode, toggle: toggleTheme } = useTheme();
  const { refreshProfile } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('parent');
  const [preferredLang, setPreferredLang] = useState<Language>(lang);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Multi-step state
  const [signupStep, setSignupStep] = useState<SignupStep>('account');
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);
  const [createdProfileId, setCreatedProfileId] = useState<string | null>(null);

  // Document uploads
  const [idCardUrl, setIdCardUrl] = useState<string | null>(null);
  const [diplomaUrl, setDiplomaUrl] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [parentIdUrl, setParentIdUrl] = useState<string | null>(null);

  // Subject selection
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<Subject[]>([]);
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [passedSubjects, setPassedSubjects] = useState<Subject[]>([]);

  const loadSubjects = async () => {
    const { data } = await supabase
      .from('subjects')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (data) setSubjects(data as Subject[]);
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError) throw signUpError;
      if (!data.user) throw new Error('Registration failed');

      const profile = await createProfile(data.user, role, fullName, phone, preferredLang);
      if (!profile) throw new Error('Failed to create profile');

      setCreatedUserId(data.user.id);
      setCreatedProfileId(profile.id);

      if (role === 'tutor') {
        // Create a minimal tutor_profile record
        await supabase.from('tutor_profiles').insert({
          user_id: profile.id,
          teaching_methods: ['online'],
          teaching_languages: [preferredLang],
        });
        setSignupStep('documents');
      } else {
        setSignupStep('documents');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('error');
      if (msg.includes('already registered') || msg.includes('already been registered')) {
        setError('This email is already registered. Please sign in instead.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentsNext = async () => {
    if (role === 'tutor') {
      if (!idCardUrl || !diplomaUrl || !photoUrl) {
        setError(t('allDocumentsRequired'));
        return;
      }
      // Save verification documents
      const { data: tpData } = await supabase
        .from('tutor_profiles')
        .select('id')
        .eq('user_id', createdProfileId)
        .maybeSingle();

      if (tpData) {
        const docs = [
          { document_type: 'national_id', file_url: idCardUrl, file_name: 'national_id' },
          { document_type: 'degree', file_url: diplomaUrl, file_name: 'diploma' },
          { document_type: 'photo', file_url: photoUrl, file_name: 'photo' },
        ];
        await supabase.from('verification_documents').insert(
          docs.map((d) => ({ ...d, tutor_profile_id: tpData.id }))
        );
      }
      // Save photo as avatar
      await supabase.from('profiles').update({ avatar_url: photoUrl }).eq('id', createdProfileId);
      await loadSubjects();
      setSignupStep('subjects');
    } else {
      if (!parentIdUrl) {
        setError(t('allDocumentsRequired'));
        return;
      }
      await supabase.from('profiles').update({ id_card_url: parentIdUrl }).eq('id', createdProfileId);
      await refreshProfile();
    }
  };

  const handleSubjectToggle = (subject: Subject) => {
    setSelectedSubjects((prev) => {
      const exists = prev.find((s) => s.id === subject.id);
      return exists ? prev.filter((s) => s.id !== subject.id) : [...prev, subject];
    });
  };

  const handleSubjectsNext = () => {
    if (selectedSubjects.length === 0) {
      setError(t('selectAtLeastOneSubject'));
      return;
    }
    setError(null);
    setCurrentTestIndex(0);
    setPassedSubjects([]);
    setSignupStep('test');
  };

  const handleTestPass = async () => {
    const subject = selectedSubjects[currentTestIndex];
    const newPassed = [...passedSubjects, subject];
    setPassedSubjects(newPassed);

    // Save assessment + tutor_subject link
    const { data: tpData } = await supabase
      .from('tutor_profiles')
      .select('id')
      .eq('user_id', createdProfileId)
      .maybeSingle();

    if (tpData) {
      await supabase.from('subject_assessments').insert({
        tutor_profile_id: tpData.id,
        subject_id: subject.id,
        score: 100,
        max_score: 100,
        status: 'passed',
        completed_at: new Date().toISOString(),
      });
      await supabase.from('tutor_subjects').insert({
        tutor_profile_id: tpData.id,
        subject_id: subject.id,
      });
    }

    if (currentTestIndex + 1 < selectedSubjects.length) {
      setCurrentTestIndex(currentTestIndex + 1);
    } else {
      // All tests done
      await refreshProfile();
    }
  };

  const handleTestSkip = async () => {
    const subject = selectedSubjects[currentTestIndex];
    const { data: tpData } = await supabase
      .from('tutor_profiles')
      .select('id')
      .eq('user_id', createdProfileId)
      .maybeSingle();

    if (tpData) {
      await supabase.from('tutor_subjects').insert({
        tutor_profile_id: tpData.id,
        subject_id: subject.id,
      });
    }

    if (currentTestIndex + 1 < selectedSubjects.length) {
      setCurrentTestIndex(currentTestIndex + 1);
    } else {
      await refreshProfile();
    }
  };

  // ===== SIGN IN =====
  if (mode === 'signin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-navy-50 via-white to-navy-50 dark:from-navy-950 dark:via-navy-900 dark:to-navy-950">
        <div className="flex items-center justify-between px-4 pt-4">
          <button onClick={onBack} className="btn-ghost p-2"><ArrowLeft size={20} /></button>
          <div className="flex items-center gap-2">
            <button onClick={() => setLang(lang === 'en' ? 'fr' : 'en')} className="btn-ghost p-2">
              <Globe size={18} /><span className="text-xs font-semibold uppercase">{lang}</span>
            </button>
            <button onClick={toggleTheme} className="btn-ghost p-2">
              {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </div>

        <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-8">
          <div className="w-full max-w-md">
            <div className="mb-8 flex flex-col items-center gap-4">
              <Logo size="lg" />
              <p className="text-center text-sm text-navy-500 dark:text-navy-400">{t('signIn')}</p>
            </div>

            <div className="card p-6 animate-slide-up sm:p-8">
              <form onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                setLoading(true);
                try {
                  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
                  if (signInError) throw signInError;
                } catch (err) {
                  const msg = err instanceof Error ? err.message : t('error');
                  if (msg.includes('Invalid login')) setError('Invalid email or password.');
                  else setError(msg);
                } finally {
                  setLoading(false);
                }
              }} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('email')}</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-field pl-10" placeholder="you@example.com" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('password')}</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="input-field pl-10" placeholder="••••••••" />
                  </div>
                </div>
                {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">{error}</div>}
                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? t('loading') : t('signIn')}
                  {!loading && <ArrowRight size={18} />}
                </button>
              </form>

              <div className="mt-6 text-center">
                <button onClick={onToggleMode} className="text-sm font-medium text-navy-600 hover:text-navy-800 dark:text-navy-300 dark:hover:text-white">
                  {t('dontHaveAccount')} <span className="font-semibold text-gold-600 dark:text-gold-400">{t('signUp')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== SIGN UP (multi-step) =====
  const steps: { id: SignupStep; label: string }[] = role === 'tutor'
    ? [
        { id: 'account', label: t('stepAccount') },
        { id: 'documents', label: t('stepDocuments') },
        { id: 'subjects', label: t('stepSubjects') },
        { id: 'test', label: t('stepTest') },
      ]
    : [
        { id: 'account', label: t('stepAccount') },
        { id: 'documents', label: t('stepDocuments') },
      ];

  const currentStepIdx = steps.findIndex((s) => s.id === signupStep);

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-50 via-white to-navy-50 dark:from-navy-950 dark:via-navy-900 dark:to-navy-950">
      <div className="flex items-center justify-between px-4 pt-4">
        <button
          onClick={() => {
            if (signupStep !== 'account') {
              const prevIdx = Math.max(0, currentStepIdx - 1);
              setSignupStep(steps[prevIdx].id);
              setError(null);
            } else {
              onBack();
            }
          }}
          className="btn-ghost p-2"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex items-center gap-2">
          <button onClick={() => setLang(lang === 'en' ? 'fr' : 'en')} className="btn-ghost p-2">
            <Globe size={18} /><span className="text-xs font-semibold uppercase">{lang}</span>
          </button>
          <button onClick={toggleTheme} className="btn-ghost p-2">
            {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </div>

      <div className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center gap-4">
            <Logo size="lg" />
            {/* Step indicator */}
            <div className="flex items-center gap-2">
              {steps.map((s, idx) => (
                <div key={s.id} className="flex items-center gap-2">
                  <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all ${
                    idx < currentStepIdx
                      ? 'bg-emerald-500 text-white'
                      : idx === currentStepIdx
                        ? 'bg-gold-400 text-white scale-110'
                        : 'bg-navy-200 text-navy-400 dark:bg-navy-800'
                  }`}>
                    {idx < currentStepIdx ? <Check size={14} /> : idx + 1}
                  </div>
                  {idx < steps.length - 1 && (
                    <div className={`h-0.5 w-6 rounded-full ${idx < currentStepIdx ? 'bg-emerald-500' : 'bg-navy-200 dark:bg-navy-800'}`} />
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs font-semibold text-navy-400">
              {steps[currentStepIdx]?.label}
            </p>
          </div>

          <div className="card p-6 animate-slide-up sm:p-8">
            {/* STEP 1: Account info + role */}
            {signupStep === 'account' && (
              <form onSubmit={handleAccountSubmit} className="space-y-4">
                <div className="mb-4">
                  <label className="mb-3 block text-sm font-semibold text-navy-700 dark:text-navy-200">{t('selectRole')}</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setRole('parent')}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${role === 'parent' ? 'border-gold-400 bg-gold-50 dark:border-gold-400 dark:bg-gold-900/20' : 'border-navy-200 hover:border-navy-300 dark:border-navy-700'}`}>
                      <Heart size={28} className={role === 'parent' ? 'text-gold-500' : 'text-navy-400'} />
                      <span className="text-sm font-semibold">{t('parent')}</span>
                    </button>
                    <button type="button" onClick={() => setRole('tutor')}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${role === 'tutor' ? 'border-gold-400 bg-gold-50 dark:border-gold-400 dark:bg-gold-900/20' : 'border-navy-200 hover:border-navy-300 dark:border-navy-700'}`}>
                      <GraduationCap size={28} className={role === 'tutor' ? 'text-gold-500' : 'text-navy-400'} />
                      <span className="text-sm font-semibold">{t('tutor')}</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('fullName')}</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
                    <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="input-field pl-10" placeholder="Jane Doe" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('phone')}</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field pl-10" placeholder="+237 6XX XXX XXX" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('preferredLanguage')}</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => setPreferredLang('en')}
                      className={`rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition-all ${preferredLang === 'en' ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'}`}>
                      {t('english')}
                    </button>
                    <button type="button" onClick={() => setPreferredLang('fr')}
                      className={`rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition-all ${preferredLang === 'fr' ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'}`}>
                      {t('french')}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('email')}</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-field pl-10" placeholder="you@example.com" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{t('password')}</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="input-field pl-10" placeholder="••••••••" />
                  </div>
                </div>

                {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">{error}</div>}

                <button type="submit" disabled={loading} className="btn-primary w-full">
                  {loading ? t('loading') : t('continueToNext')}
                  {!loading && <ArrowRight size={18} />}
                </button>
              </form>
            )}

            {/* STEP 2: Documents */}
            {signupStep === 'documents' && createdUserId && (
              <div className="space-y-5">
                <p className="text-xs text-navy-400">{t('documentsRequired')}</p>

                {role === 'tutor' ? (
                  <>
                    <FileUploadField
                      label={t('uploadNationalId')}
                      description={t('uploadNationalIdDesc')}
                      bucket="verification-docs"
                      userId={createdUserId}
                      onUploaded={setIdCardUrl}
                      icon={IdCard}
                    />
                    <FileUploadField
                      label={t('uploadDiploma')}
                      description={t('uploadDiplomaDesc')}
                      accept="image/*,.pdf"
                      bucket="verification-docs"
                      userId={createdUserId}
                      onUploaded={setDiplomaUrl}
                      icon={FileText}
                    />
                    <FileUploadField
                      label={t('uploadPhoto')}
                      description={t('uploadPhotoDesc')}
                      bucket="verification-docs"
                      userId={createdUserId}
                      onUploaded={setPhotoUrl}
                      icon={Camera}
                      capture="user"
                    />
                  </>
                ) : (
                  <FileUploadField
                    label={t('uploadParentId')}
                    description={t('uploadParentIdDesc')}
                    bucket="parent-docs"
                    userId={createdUserId}
                    onUploaded={setParentIdUrl}
                    icon={IdCard}
                  />
                )}

                {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">{error}</div>}

                <button onClick={handleDocumentsNext} disabled={loading} className="btn-primary w-full">
                  {t('continueToNext')} <ArrowRight size={18} />
                </button>
              </div>
            )}

            {/* STEP 3: Subject selection (tutors only) */}
            {signupStep === 'subjects' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-gold-500" />
                  <h3 className="font-display text-sm font-bold text-navy-900 dark:text-white">{t('selectSubjects')}</h3>
                </div>
                <p className="text-xs text-navy-400">{t('selectSubjectsDesc')}</p>

                <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto">
                  {subjects.map((subject) => {
                    const selected = selectedSubjects.some((s) => s.id === subject.id);
                    const name = lang === 'fr' && subject.name_fr ? subject.name_fr : subject.name;
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => handleSubjectToggle(subject)}
                        className={`flex items-center gap-2 rounded-xl border-2 p-3 text-left text-sm transition-all ${
                          selected
                            ? 'border-gold-400 bg-gold-50 dark:border-gold-400 dark:bg-gold-900/20'
                            : 'border-navy-200 hover:border-navy-300 dark:border-navy-700'
                        }`}
                      >
                        <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${selected ? 'bg-gold-400 text-white' : 'bg-navy-100 dark:bg-navy-800'}`}>
                          {selected && <Check size={14} />}
                        </div>
                        <span className="text-xs font-medium text-navy-700 dark:text-navy-200">{name}</span>
                      </button>
                    );
                  })}
                </div>

                {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">{error}</div>}

                <button onClick={handleSubjectsNext} className="btn-primary w-full">
                  {t('continueToNext')} <ArrowRight size={18} />
                </button>
              </div>
            )}

            {/* STEP 4: Subject tests (tutors only) */}
            {signupStep === 'test' && selectedSubjects.length > 0 && (
              <div className="space-y-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-navy-400">
                    {currentTestIndex + 1} / {selectedSubjects.length}
                  </span>
                  <span className="text-xs text-emerald-500">
                    {passedSubjects.length} {lang === 'en' ? 'passed' : 'réussis'}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="h-1.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                  <div className="h-full rounded-full bg-gold-400 transition-all"
                    style={{ width: `${((currentTestIndex) / selectedSubjects.length) * 100}%` }} />
                </div>

                <SubjectTest
                  subject={selectedSubjects[currentTestIndex]}
                  userId={createdUserId!}
                  onPass={handleTestPass}
                  onSkip={handleTestSkip}
                />
              </div>
            )}

            {loading && (
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-navy-400">
                <Spinner size={20} /> {t('loading')}
              </div>
            )}
          </div>

          {signupStep === 'account' && (
            <div className="mt-6 text-center">
              <button onClick={onToggleMode} className="text-sm font-medium text-navy-600 hover:text-navy-800 dark:text-navy-300 dark:hover:text-white">
                {t('alreadyHaveAccount')} <span className="font-semibold text-gold-600 dark:text-gold-400">{t('signIn')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
