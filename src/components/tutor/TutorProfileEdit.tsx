import { useEffect, useState } from 'react';
import { ArrowLeft, Save, Plus, X, BookOpen, Globe, Home, Video, MapPin, FileText, Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';
import type { TutorProfile, City, Subject, Qualification, VerificationDocument, VerificationStatus } from '@/lib/types';

interface TutorProfileEditProps {
  onBack: () => void;
}

export function TutorProfileEdit({ onBack }: TutorProfileEditProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [tutorProfile, setTutorProfile] = useState<TutorProfile | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [qualifications, setQualifications] = useState<Qualification[]>([]);
  const [documents, setDocuments] = useState<VerificationDocument[]>([]);

  // Form state
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [teachingMethods, setTeachingMethods] = useState<string[]>([]);
  const [teachingLanguages, setTeachingLanguages] = useState<string[]>([]);
  const [serviceArea, setServiceArea] = useState('');
  const [cityId, setCityId] = useState('');
  const [rateMin, setRateMin] = useState(2000);
  const [rateMax, setRateMax] = useState(5000);

  // New qualification form
  const [showQualForm, setShowQualForm] = useState(false);
  const [qualDegree, setQualDegree] = useState('');
  const [qualInstitution, setQualInstitution] = useState('');
  const [qualYear, setQualYear] = useState('');

  useEffect(() => {
    loadData();
  }, [profile]);

  const loadData = async () => {
    if (!profile) return;
    setLoading(true);

    const [citiesRes, subjectsRes] = await Promise.all([
      supabase.from('cities').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('subjects').select('*').eq('is_active', true).order('sort_order'),
    ]);
    if (citiesRes.data) setCities(citiesRes.data);
    if (subjectsRes.data) setAllSubjects(subjectsRes.data);

    const { data: tp } = await supabase
      .from('tutor_profiles')
      .select('*')
      .eq('user_id', profile.id)
      .maybeSingle();

    if (tp) {
      const tpData = tp as TutorProfile;
      setTutorProfile(tpData);
      setBio(tpData.bio ?? '');
      setExperienceYears(tpData.experience_years);
      setTeachingMethods(tpData.teaching_methods);
      setTeachingLanguages(tpData.teaching_languages);
      setServiceArea(tpData.service_area ?? '');
      setCityId(tpData.city_id ?? '');
      setRateMin(tpData.hourly_rate_min);
      setRateMax(tpData.hourly_rate_max);

      // Load tutor subjects
      const { data: tsData } = await supabase
        .from('tutor_subjects')
        .select('subject_id')
        .eq('tutor_profile_id', tpData.id);
      if (tsData) setSelectedSubjects(tsData.map((s) => s.subject_id));

      // Load qualifications
      const { data: qualData } = await supabase
        .from('qualifications')
        .select('*')
        .eq('tutor_profile_id', tpData.id)
        .order('created_at');
      if (qualData) setQualifications(qualData as Qualification[]);

      // Load documents
      const { data: docData } = await supabase
        .from('verification_documents')
        .select('*')
        .eq('tutor_profile_id', tpData.id)
        .order('created_at');
      if (docData) setDocuments(docData as VerificationDocument[]);
    }

    setLoading(false);
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);

    const profileData = {
      user_id: profile.id,
      bio: bio || null,
      experience_years: experienceYears,
      teaching_methods: teachingMethods,
      teaching_languages: teachingLanguages,
      service_area: serviceArea || null,
      city_id: cityId || null,
      hourly_rate_min: rateMin,
      hourly_rate_max: rateMax,
      updated_at: new Date().toISOString(),
    };

    let profileId = tutorProfile?.id;

    if (tutorProfile) {
      await supabase.from('tutor_profiles').update(profileData).eq('id', tutorProfile.id);
    } else {
      const { data } = await supabase.from('tutor_profiles').insert(profileData).select().maybeSingle();
      if (data) {
        profileId = data.id;
        setTutorProfile(data as TutorProfile);
      }
    }

    if (profileId) {
      // Sync subjects
      const { data: existing } = await supabase
        .from('tutor_subjects')
        .select('id, subject_id')
        .eq('tutor_profile_id', profileId);
      const existingIds = (existing ?? []).map((e) => e.subject_id);
      const toAdd = selectedSubjects.filter((s) => !existingIds.includes(s));
      const toRemove = (existing ?? []).filter((e) => !selectedSubjects.includes(e.subject_id));

      if (toAdd.length > 0) {
        await supabase.from('tutor_subjects').insert(toAdd.map((s) => ({ tutor_profile_id: profileId, subject_id: s })));
      }
      if (toRemove.length > 0) {
        await supabase.from('tutor_subjects').delete().in('id', toRemove.map((r) => r.id));
      }
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const addQualification = async () => {
    if (!tutorProfile || !qualDegree || !qualInstitution) return;
    const { data } = await supabase
      .from('qualifications')
      .insert({
        tutor_profile_id: tutorProfile.id,
        degree: qualDegree,
        institution: qualInstitution,
        year: qualYear ? parseInt(qualYear) : null,
      })
      .select()
      .maybeSingle();
    if (data) {
      setQualifications([...qualifications, data as Qualification]);
      setQualDegree('');
      setQualInstitution('');
      setQualYear('');
      setShowQualForm(false);
    }
  };

  const deleteQualification = async (id: string) => {
    await supabase.from('qualifications').delete().eq('id', id);
    setQualifications(qualifications.filter((q) => q.id !== id));
  };

  const toggleArray = (arr: string[], val: string) => {
    return arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];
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
      <div className="sticky top-0 z-20 glass border-b border-navy-100/50 dark:border-navy-800/50">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <button onClick={onBack} className="btn-ghost p-2">
            <ArrowLeft size={20} />
          </button>
          <h1 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            {tutorProfile ? t('edit') : lang === 'en' ? 'Set Up Profile' : 'Configurer'} {t('profile')}
          </h1>
          <button onClick={handleSave} disabled={saving} className="btn-primary px-4 py-2 text-xs">
            <Save size={16} />
            {saved ? '✓' : t('save')}
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-md space-y-4 px-4 py-4">
        {/* About */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('about')}</h2>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="input-field mt-3 min-h-[100px] resize-none"
            placeholder={lang === 'en' ? 'Tell parents about your teaching style and experience...' : 'Parlez aux parents de votre style d\'enseignement...'}
          />
          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold text-navy-400">{t('experience')}</label>
            <input
              type="number"
              min={0}
              max={50}
              value={experienceYears}
              onChange={(e) => setExperienceYears(parseInt(e.target.value) || 0)}
              className="input-field py-2.5"
            />
          </div>
        </div>

        {/* Teaching methods */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('teachingMethod')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => setTeachingMethods(toggleArray(teachingMethods, 'home'))}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                teachingMethods.includes('home') ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'
              }`}
            >
              <Home size={18} /> {t('methodHome')}
            </button>
            <button
              onClick={() => setTeachingMethods(toggleArray(teachingMethods, 'online'))}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                teachingMethods.includes('online') ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800' : 'border-navy-200 text-navy-500 dark:border-navy-700'
              }`}
            >
              <Video size={18} /> {t('methodOnline')}
            </button>
          </div>
        </div>

        {/* Teaching languages */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('teachingLanguage')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              onClick={() => setTeachingLanguages(toggleArray(teachingLanguages, 'en'))}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                teachingLanguages.includes('en') ? 'border-gold-400 bg-gold-50 text-gold-700 dark:border-gold-400 dark:bg-gold-900/20' : 'border-navy-200 text-navy-500 dark:border-navy-700'
              }`}
            >
              <Globe size={18} /> {t('english')}
            </button>
            <button
              onClick={() => setTeachingLanguages(toggleArray(teachingLanguages, 'fr'))}
              className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                teachingLanguages.includes('fr') ? 'border-gold-400 bg-gold-50 text-gold-700 dark:border-gold-400 dark:bg-gold-900/20' : 'border-navy-200 text-navy-500 dark:border-navy-700'
              }`}
            >
              <Globe size={18} /> {t('french')}
            </button>
          </div>
        </div>

        {/* Subjects */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
            <BookOpen size={18} className="text-gold-500" /> {t('subjects')}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {allSubjects.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSubjects(toggleArray(selectedSubjects, s.id))}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                  selectedSubjects.includes(s.id)
                    ? 'bg-navy-800 text-white dark:bg-navy-700'
                    : 'bg-navy-100 text-navy-500 dark:bg-navy-800 dark:text-navy-400'
                }`}
              >
                {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
              </button>
            ))}
          </div>
        </div>

        {/* Location & Rate */}
        <div className="card p-5">
          <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('location')} & {t('hourlyRate')}</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-400">{t('city')}</label>
              <select value={cityId} onChange={(e) => setCityId(e.target.value)} className="input-field py-2.5">
                <option value="">—</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-400">{t('serviceArea')}</label>
              <input type="text" value={serviceArea} onChange={(e) => setServiceArea(e.target.value)} className="input-field py-2.5" placeholder={lang === 'en' ? 'e.g., Bonapriso, Akwa, Bonanjo' : 'ex: Bonapriso, Akwa'} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-400">{lang === 'en' ? 'Min Rate' : 'Tarif min'} ({t('fcfa')})</label>
                <input type="number" step={500} min={0} value={rateMin} onChange={(e) => setRateMin(parseInt(e.target.value) || 0)} className="input-field py-2.5" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-400">{lang === 'en' ? 'Max Rate' : 'Tarif max'} ({t('fcfa')})</label>
                <input type="number" step={500} min={0} value={rateMax} onChange={(e) => setRateMax(parseInt(e.target.value) || 0)} className="input-field py-2.5" />
              </div>
            </div>
          </div>
        </div>

        {/* Qualifications */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">{t('qualifications')}</h2>
            <button onClick={() => setShowQualForm(!showQualForm)} className="btn-ghost p-1.5 text-gold-600 dark:text-gold-400">
              <Plus size={18} />
            </button>
          </div>

          {showQualForm && (
            <div className="mt-3 space-y-2 rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
              <input type="text" value={qualDegree} onChange={(e) => setQualDegree(e.target.value)} className="input-field py-2.5" placeholder={lang === 'en' ? 'Degree (e.g., BSc Mathematics)' : 'Diplôme'} />
              <input type="text" value={qualInstitution} onChange={(e) => setQualInstitution(e.target.value)} className="input-field py-2.5" placeholder={lang === 'en' ? 'Institution' : 'Institution'} />
              <input type="number" value={qualYear} onChange={(e) => setQualYear(e.target.value)} className="input-field py-2.5" placeholder={lang === 'en' ? 'Year' : 'Année'} />
              <button onClick={addQualification} className="btn-primary w-full py-2.5 text-xs">{t('save')}</button>
            </div>
          )}

          {qualifications.length > 0 && (
            <div className="mt-3 space-y-2">
              {qualifications.map((q) => (
                <div key={q.id} className="flex items-start justify-between rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                  <div>
                    <p className="text-sm font-semibold text-navy-900 dark:text-white">{q.degree}</p>
                    <p className="text-xs text-navy-500 dark:text-navy-400">{q.institution}{q.year ? ` • ${q.year}` : ''}</p>
                  </div>
                  <button onClick={() => deleteQualification(q.id)} className="btn-ghost p-1 text-red-500">
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Verification documents */}
        {tutorProfile && (
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-900 dark:text-white">
              <FileText size={18} className="text-gold-500" />
              {lang === 'en' ? 'Verification Documents' : 'Documents de vérification'}
            </h2>
            <p className="mt-2 text-xs text-navy-400">
              {lang === 'en' ? 'Upload your ID and qualifications for verification. These are private — only you and admins can see them.' : 'Téléchargez votre pièce d\'identité et qualifications. Ceux-ci sont privés.'}
            </p>
            {documents.length > 0 && (
              <div className="mt-3 space-y-2">
                {documents.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-xl bg-navy-50 p-3 dark:bg-navy-800/50">
                    <div>
                      <p className="text-sm font-semibold capitalize text-navy-900 dark:text-white">{d.document_type.replace('_', ' ')}</p>
                      <p className="text-xs text-navy-500">{d.file_name ?? d.file_url}</p>
                    </div>
                    <span className={`badge ${
                      d.status === 'approved' ? 'badge-verified' :
                      d.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' :
                      'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                    }`}>{d.status}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3 rounded-xl border-2 border-dashed border-navy-200 p-4 text-center dark:border-navy-700">
              <Upload size={24} className="mx-auto text-navy-300" />
              <p className="mt-2 text-xs text-navy-400">
                {lang === 'en' ? 'Document upload requires storage setup. Coming soon.' : 'Le téléchargement nécessite une configuration de stockage.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
