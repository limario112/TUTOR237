import { useState, useEffect, useCallback } from 'react';
import {
  Search, MapPin, SlidersHorizontal, X, Star, Globe, Home, Video,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { VerificationBadge } from '@/components/ui/Badges';
import { Spinner } from '@/components/ui/Spinner';
import type { TutorWithDetails, City, Subject } from '@/lib/types';

interface TutorSearchProps {
  onTutorClick: (tutorId: string) => void;
}

export function TutorSearch({ onTutorClick }: TutorSearchProps) {
  const { t, lang } = useLang();
  const [tutors, setTutors] = useState<TutorWithDetails[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [minRating, setMinRating] = useState(0);
  const [maxPrice, setMaxPrice] = useState(20000);

  useEffect(() => {
    loadFilters();
  }, []);

  const loadFilters = async () => {
    const [citiesRes, subjectsRes] = await Promise.all([
      supabase.from('cities').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('subjects').select('*').eq('is_active', true).order('sort_order'),
    ]);
    if (citiesRes.data) setCities(citiesRes.data);
    if (subjectsRes.data) setSubjects(subjectsRes.data);
  };

  const loadTutors = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('tutor_profiles')
      .select(`
        *,
        profile:profiles!user_id(id, full_name, avatar_url),
        city:cities(id, name),
        subjects:tutor_subjects(subject:subjects(id, name, name_fr)),
        qualifications:qualifications(degree, institution, year)
      `)
      .eq('verification_status', 'approved');

    if (cityFilter !== 'all') {
      query = query.eq('city_id', cityFilter);
    }
    if (maxPrice < 20000) {
      query = query.lte('hourly_rate_min', maxPrice);
    }
    if (minRating > 0) {
      query = query.gte('rating_avg', minRating);
    }

    const { data, error } = await query.order('is_featured', { ascending: false }).order('rating_avg', { ascending: false }).limit(30);

    if (error) {
      console.error('Error loading tutors:', error);
      setTutors([]);
      setLoading(false);
      return;
    }

    let results = (data ?? []).map((t) => ({
      ...t,
      subjects: (t.subjects ?? []).map((s: { subject: Subject }) => s.subject),
      qualifications: t.qualifications ?? [],
    })) as TutorWithDetails[];

    // Client-side filtering for subjects and methods (array contains)
    if (subjectFilter !== 'all') {
      results = results.filter((r) => r.subjects.some((s) => s.id === subjectFilter));
    }
    if (methodFilter !== 'all') {
      results = results.filter((r) => r.teaching_methods.includes(methodFilter));
    }
    if (langFilter !== 'all') {
      results = results.filter((r) => r.teaching_languages.includes(langFilter));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      results = results.filter(
        (r) =>
          r.profile?.full_name?.toLowerCase().includes(q) ||
          r.bio?.toLowerCase().includes(q) ||
          r.subjects.some((s) => s.name.toLowerCase().includes(q)) ||
          r.city?.name?.toLowerCase().includes(q) ||
          r.service_area?.toLowerCase().includes(q)
      );
    }

    setTutors(results);
    setLoading(false);
  }, [cityFilter, subjectFilter, methodFilter, langFilter, minRating, maxPrice, searchQuery]);

  useEffect(() => {
    const debounce = setTimeout(loadTutors, 300);
    return () => clearTimeout(debounce);
  }, [loadTutors]);

  const clearFilters = () => {
    setCityFilter('all');
    setSubjectFilter('all');
    setMethodFilter('all');
    setLangFilter('all');
    setMinRating(0);
    setMaxPrice(20000);
    setSearchQuery('');
  };

  const hasActiveFilters =
    cityFilter !== 'all' || subjectFilter !== 'all' || methodFilter !== 'all' ||
    langFilter !== 'all' || minRating > 0 || maxPrice < 20000 || searchQuery.trim() !== '';

  return (
    <div className="min-h-screen pb-24">
      {/* Search header */}
      <div className="sticky top-0 z-20 glass border-b border-navy-100/50 dark:border-navy-800/50">
        <div className="px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="input-field pl-10 py-2.5"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl border-2 transition-colors ${
                showFilters || hasActiveFilters
                  ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800 dark:text-navy-100'
                  : 'border-navy-200 text-navy-500 dark:border-navy-700'
              }`}
            >
              <SlidersHorizontal size={18} />
              {hasActiveFilters && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold-400 text-[9px] font-bold text-navy-950">
                  !
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="animate-slide-down border-t border-navy-100 dark:border-navy-800 px-4 py-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-navy-800 dark:text-navy-100">{t('filterBy')}</h3>
                <button onClick={clearFilters} className="text-xs font-semibold text-gold-600 dark:text-gold-400">
                  {t('clearFilters')}
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-500 dark:text-navy-400">{t('city')}</label>
                <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="input-field py-2.5">
                  <option value="all">{t('all')}</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-500 dark:text-navy-400">{t('subject')}</label>
                <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="input-field py-2.5">
                  <option value="all">{t('all')}</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-500 dark:text-navy-400">{t('teachingMethod')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'all', label: t('all'), icon: null },
                    { val: 'home', label: t('methodHome'), icon: Home },
                    { val: 'online', label: t('methodOnline'), icon: Video },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.val}
                        onClick={() => setMethodFilter(opt.val)}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 text-xs font-semibold transition-all ${
                          methodFilter === opt.val
                            ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800'
                            : 'border-navy-200 text-navy-500 dark:border-navy-700'
                        }`}
                      >
                        {Icon && <Icon size={14} />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-500 dark:text-navy-400">{t('teachingLanguage')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'all', label: t('all') },
                    { val: 'en', label: t('english') },
                    { val: 'fr', label: t('french') },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      onClick={() => setLangFilter(opt.val)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border-2 py-2 text-xs font-semibold transition-all ${
                        langFilter === opt.val
                          ? 'border-navy-500 bg-navy-50 text-navy-700 dark:border-navy-400 dark:bg-navy-800'
                          : 'border-navy-200 text-navy-500 dark:border-navy-700'
                      }`}
                    >
                      {opt.val !== 'all' && <Globe size={14} />}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-500 dark:text-navy-400">
                  {t('rating')}: {minRating > 0 ? `${minRating}+` : t('all')}
                </label>
                <div className="flex items-center gap-2">
                  {[0, 3, 4, 4.5].map((r) => (
                    <button
                      key={r}
                      onClick={() => setMinRating(r)}
                      className={`flex items-center gap-1 rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition-all ${
                        minRating === r
                          ? 'border-gold-400 bg-gold-50 text-gold-700 dark:border-gold-400 dark:bg-gold-900/20'
                          : 'border-navy-200 text-navy-500 dark:border-navy-700'
                      }`}
                    >
                      {r === 0 ? t('all') : <><Star size={12} className="fill-current" />{r}+</>}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-500 dark:text-navy-400">
                  {t('priceRange')}: max {maxPrice.toLocaleString()} {t('fcfa')}
                </label>
                <input
                  type="range"
                  min={1000}
                  max={20000}
                  step={500}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-gold-400"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      <div className="px-4 py-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-navy-500 dark:text-navy-400">
            {loading ? t('loading') : `${tutors.length} ${t('resultsFound')}`}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner size={32} />
          </div>
        ) : tutors.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search size={48} className="text-navy-300 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">{t('noResults')}</p>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="btn-outline mt-4">
                {t('clearFilters')}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {tutors.map((tutor) => (
              <button
                key={tutor.id}
                onClick={() => onTutorClick(tutor.id)}
                className="card group flex w-full items-start gap-3 p-4 text-left transition-all hover:shadow-card-hover"
              >
                <Avatar src={tutor.profile?.avatar_url} name={tutor.profile?.full_name} size={60} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate font-display text-base font-bold text-navy-900 dark:text-white">
                      {tutor.profile?.full_name}
                    </h3>
                    <span className="shrink-0 font-display text-sm font-bold text-navy-900 dark:text-white">
                      {tutor.hourly_rate_min.toLocaleString()}
                      <span className="text-xs font-normal text-navy-400"> {t('fcfa')}</span>
                    </span>
                  </div>

                  <div className="mt-1 flex items-center gap-2">
                    <VerificationBadge status={tutor.verification_status} />
                    <span className="flex items-center gap-0.5 text-xs text-navy-400 dark:text-navy-500">
                      <MapPin size={12} />
                      {tutor.city?.name ?? 'Douala'}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-navy-600 dark:text-navy-300">
                    {tutor.bio ?? 'Experienced tutor helping students excel.'}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tutor.subjects.slice(0, 4).map((s) => (
                      <span key={s.id} className="badge badge-navy">
                        {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
                      </span>
                    ))}
                    {tutor.subjects.length > 4 && (
                      <span className="badge badge-navy">+{tutor.subjects.length - 4}</span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-3">
                    {tutor.teaching_languages.includes('en') && (
                      <span className="flex items-center gap-1 text-xs text-navy-400 dark:text-navy-500">
                        <Globe size={12} /> EN
                      </span>
                    )}
                    {tutor.teaching_languages.includes('fr') && (
                      <span className="flex items-center gap-1 text-xs text-navy-400 dark:text-navy-500">
                        <Globe size={12} /> FR
                      </span>
                    )}
                    {tutor.teaching_methods.includes('home') && (
                      <span className="flex items-center gap-1 text-xs text-navy-400 dark:text-navy-500">
                        <Home size={12} /> {t('methodHome')}
                      </span>
                    )}
                    {tutor.teaching_methods.includes('online') && (
                      <span className="flex items-center gap-1 text-xs text-navy-400 dark:text-navy-500">
                        <Video size={12} /> {t('methodOnline')}
                      </span>
                    )}
                  </div>

                  {tutor.rating_count > 0 && (
                    <div className="mt-2">
                      <StarRating rating={tutor.rating_avg} count={tutor.rating_count} size={14} showNumber />
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
