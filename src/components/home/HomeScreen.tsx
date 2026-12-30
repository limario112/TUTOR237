import { useState, useEffect } from 'react';
import {
  Search, MapPin, GraduationCap, Home, Video, Star, ShieldCheck,
  Clock, Users, Award, ArrowRight, Moon, Sun, Globe, Menu, X,
  CheckCircle2, BookOpen, Heart, TrendingUp, Quote, Building2,
  MessageCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { StarRating } from '@/components/ui/StarRating';
import { VerificationBadge } from '@/components/ui/Badges';
import type { TutorWithDetails, Subject } from '@/lib/types';

interface HomeScreenProps {
  onSignIn: () => void;
  onSignUp: () => void;
  onTutorClick: (tutorId: string) => void;
}

export function HomeScreen({ onSignIn, onSignUp, onTutorClick }: HomeScreenProps) {
  const { t, lang, setLang } = useLang();
  const { mode: themeMode, toggle: toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredTutors, setFeaturedTutors] = useState<TutorWithDetails[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [tutorsRes, subjectsRes] = await Promise.all([
      supabase
        .from('tutor_profiles')
        .select(`
          *,
          profile:profiles!user_id(id, full_name, avatar_url),
          city:cities(id, name),
          subjects:tutor_subjects(subject:subjects(id, name, name_fr)),
          qualifications:qualifications(degree, institution, year)
        `)
        .eq('verification_status', 'approved')
        .eq('is_featured', true)
        .limit(6),
      supabase.from('subjects').select('*').eq('is_active', true).order('sort_order').limit(8),
    ]);

    if (tutorsRes.data) {
      setFeaturedTutors(
        tutorsRes.data.map((t) => ({
          ...t,
          subjects: (t.subjects ?? []).map((s: { subject: Subject }) => s.subject),
          qualifications: t.qualifications ?? [],
        })) as TutorWithDetails[]
      );
    }
    if (subjectsRes.data) setSubjects(subjectsRes.data);
    setLoading(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSignUp();
  };

  const subjectIcons: Record<string, typeof BookOpen> = {
    Calculator: BookOpen, Atom: BookOpen, FlaskConical: BookOpen, Dna: BookOpen,
    Languages: BookOpen, Globe: BookOpen, Scroll: BookOpen, Landmark: BookOpen,
    TrendingUp: BookOpen, Laptop: BookOpen, Beaker: BookOpen, BookOpen: BookOpen,
    Church: BookOpen, ShoppingBag: BookOpen, Mountain: BookOpen, Brain: BookOpen,
  };

  return (
    <div className="min-h-screen bg-white dark:bg-navy-950">
      {/* Header */}
      <header className="sticky top-0 z-40 glass border-b border-navy-100/50 dark:border-navy-800/50">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo size="md" />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'fr' : 'en')}
              className="btn-ghost p-2"
              aria-label="Toggle language"
            >
              <Globe size={18} />
              <span className="text-xs font-semibold uppercase">{lang}</span>
            </button>
            <button onClick={toggleTheme} className="btn-ghost p-2" aria-label="Toggle theme">
              {themeMode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button onClick={onSignIn} className="btn-ghost hidden sm:flex">
              {t('signIn')}
            </button>
            <button onClick={onSignUp} className="btn-primary hidden sm:flex">
              {t('getStarted')}
              <ArrowRight size={16} />
            </button>
            <button onClick={() => setMenuOpen(!menuOpen)} className="btn-ghost p-2 sm:hidden">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {/* Mobile menu */}
        {menuOpen && (
          <div className="border-t border-navy-100 dark:border-navy-800 px-4 py-4 sm:hidden">
            <div className="flex flex-col gap-3">
              <button onClick={() => { onSignIn(); setMenuOpen(false); }} className="btn-outline w-full">
                {t('signIn')}
              </button>
              <button onClick={() => { onSignUp(); setMenuOpen(false); }} className="btn-primary w-full">
                {t('getStarted')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-950 to-navy-900" />
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-10 h-72 w-72 rounded-full bg-gold-400/10 blur-3xl" />
          <div className="absolute right-0 top-1/4 h-96 w-96 rounded-full bg-navy-600/20 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-gold-500/8 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-gold-400/10 px-4 py-2 text-xs font-semibold text-gold-300 ring-1 ring-gold-400/20">
              <MapPin size={14} />
              {lang === 'en' ? 'Now serving Douala & Yaoundé' : 'Disponible à Douala et Yaoundé'}
            </div>

            <h1 className="max-w-3xl text-balance font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
              {t('welcomeTitle')}
            </h1>

            <p className="mt-4 max-w-xl text-balance text-base text-navy-200 sm:text-lg">
              {t('welcomeSubtitle')}
            </p>

            {/* Search bar */}
            <form onSubmit={handleSearch} className="mt-8 w-full max-w-2xl">
              <div className="flex flex-col gap-2 rounded-2xl bg-white/95 p-2 shadow-2xl dark:bg-navy-900/95 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" size={20} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full rounded-xl border-0 bg-transparent py-3 pl-10 pr-4 text-sm text-navy-900 placeholder-navy-400 outline-none dark:text-white"
                  />
                </div>
                <button type="submit" className="btn-primary justify-center sm:px-8">
                  <Search size={18} />
                  {t('search')}
                </button>
              </div>
            </form>

            {/* Quick stats */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-center sm:gap-12">
              <div>
                <div className="font-display text-2xl font-bold text-gold-400">{featuredTutors.length > 0 ? `${featuredTutors.length}+` : '—'}</div>
                <div className="text-xs text-navy-300">{t('verifiedTutors')}</div>
              </div>
              <div className="h-8 w-px bg-navy-700" />
              <div>
                <div className="font-display text-2xl font-bold text-gold-400">20+</div>
                <div className="text-xs text-navy-300">{lang === 'en' ? 'Subjects' : 'Matières'}</div>
              </div>
              <div className="h-8 w-px bg-navy-700" />
              <div>
                <div className="font-display text-2xl font-bold text-gold-400">2</div>
                <div className="text-xs text-navy-300">{lang === 'en' ? 'Cities' : 'Villes'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories: Home & Online Tutoring */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card group flex items-center gap-4 p-6 transition-all hover:shadow-card-hover">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-100 text-navy-700 transition-colors group-hover:bg-navy-800 group-hover:text-white dark:bg-navy-800 dark:text-navy-100">
              <Home size={26} />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">{t('homeTutoring')}</h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                {lang === 'en'
                  ? 'Qualified tutors come to your home for in-person sessions.'
                  : 'Des tuteurs qualifiés se déplacent à votre domicile.'}
              </p>
            </div>
          </div>

          <div className="card group flex items-center gap-4 p-6 transition-all hover:shadow-card-hover">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gold-100 text-gold-600 transition-colors group-hover:bg-gold-400 group-hover:text-navy-950 dark:bg-gold-900/30 dark:text-gold-400">
              <Video size={26} />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">{t('onlineTutoring')}</h3>
              <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                {lang === 'en'
                  ? 'Learn from anywhere with secure online video sessions.'
                  : 'Apprenez de partout avec des séances vidéo sécurisées.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Subjects */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white">{t('popularSubjects')}</h2>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'Browse tutors by subject' : 'Parcourez par matière'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {subjects.map((subject) => {
            const Icon = subjectIcons[subject.icon] ?? BookOpen;
            return (
              <button
                key={subject.id}
                onClick={onSignUp}
                className="card group flex flex-col items-center gap-3 p-5 text-center transition-all hover:shadow-card-hover hover:-translate-y-0.5"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-navy-700 transition-colors group-hover:bg-gold-100 group-hover:text-gold-600 dark:bg-navy-800 dark:text-navy-200">
                  <Icon size={22} />
                </div>
                <span className="text-sm font-semibold text-navy-800 dark:text-navy-100">
                  {lang === 'fr' && subject.name_fr ? subject.name_fr : subject.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Tutors */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white">{t('featuredTutors')}</h2>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'Hand-picked, verified educators' : 'Éducateurs vérifiés et sélectionnés'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-64 animate-pulse bg-navy-100/50 dark:bg-navy-900/50" />
            ))}
          </div>
        ) : featuredTutors.length === 0 ? (
          <div className="card flex flex-col items-center justify-center py-16 text-center">
            <GraduationCap size={48} className="text-navy-300 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en'
                ? 'Verified tutors will appear here soon. Sign up to be notified!'
                : 'Les tuteurs vérifiés apparaîtront bientôt. Inscrivez-vous pour être notifié!'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTutors.map((tutor) => (
              <button
                key={tutor.id}
                onClick={() => onTutorClick(tutor.id)}
                className="card group flex flex-col p-5 text-left transition-all hover:shadow-card-hover hover:-translate-y-1"
              >
                <div className="flex items-start gap-3">
                  <Avatar src={tutor.profile?.avatar_url} name={tutor.profile?.full_name} size={56} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-base font-bold text-navy-900 dark:text-white">
                      {tutor.profile?.full_name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-navy-500 dark:text-navy-400">
                      <MapPin size={12} />
                      {tutor.city?.name ?? 'Douala'}
                    </p>
                    <div className="mt-1.5">
                      <VerificationBadge status={tutor.verification_status} />
                    </div>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-sm text-navy-600 dark:text-navy-300">
                  {tutor.bio ?? 'Experienced tutor passionate about helping students excel.'}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tutor.subjects.slice(0, 3).map((s) => (
                    <span key={s.id} className="badge badge-navy">
                      {lang === 'fr' && s.name_fr ? s.name_fr : s.name}
                    </span>
                  ))}
                  {tutor.subjects.length > 3 && (
                    <span className="badge badge-navy">+{tutor.subjects.length - 3}</span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-navy-100 pt-4 dark:border-navy-800">
                  <StarRating rating={tutor.rating_avg} count={tutor.rating_count} size={14} />
                  <span className="font-display text-sm font-bold text-navy-900 dark:text-white">
                    {tutor.hourly_rate_min.toLocaleString()} {t('fcfa')}
                    <span className="text-xs font-normal text-navy-400"> {t('perHour')}</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="bg-navy-50 dark:bg-navy-900/50">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-10 text-center">
            <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white sm:text-3xl">{t('howItWorks')}</h2>
            <p className="mt-2 text-sm text-navy-500 dark:text-navy-400">
              {lang === 'en' ? 'Three simple steps to find your tutor' : 'Trois étapes simples pour trouver votre tuteur'}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { icon: Search, title: lang === 'en' ? 'Search & Filter' : 'Rechercher & Filtrer', desc: lang === 'en' ? 'Browse verified tutors by subject, city, language, and price.' : 'Parcourez les tuteurs vérifiés par matière, ville, langue et prix.' },
              { icon: GraduationCap, title: lang === 'en' ? 'Book a Session' : 'Réserver une séance', desc: lang === 'en' ? 'Choose home or online tutoring and send a booking request.' : 'Choisissez le tutorat à domicile ou en ligne et envoyez une demande.' },
              { icon: CheckCircle2, title: lang === 'en' ? 'Learn & Excel' : 'Apprendre & Exceller', desc: lang === 'en' ? 'Track attendance with QR codes, review your tutor, and watch progress.' : "Suivez la présence avec des codes QR, évaluez votre tuteur et progressez." },
            ].map((step, i) => (
              <div key={i} className="card relative p-6 text-center">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gold-400 px-3 py-0.5 text-xs font-bold text-navy-950">
                  {t('step')} {i + 1}
                </div>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-200">
                  <step.icon size={28} />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">{step.title}</h3>
                <p className="mt-2 text-sm text-navy-500 dark:text-navy-400">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Parents */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-navy-800 to-navy-950 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-400/20">
                  <Heart size={24} className="text-gold-400" />
                </div>
                <h3 className="font-display text-xl font-bold text-white">{t('benefitsForParents')}</h3>
              </div>
            </div>
            <div className="space-y-3 p-6">
              {[
                { icon: ShieldCheck, text: lang === 'en' ? 'All tutors are verified and background-checked' : 'Tous les tuteurs sont vérifiés' },
                { icon: Users, text: lang === 'en' ? 'Manage profiles for each of your children' : 'Gérez les profils de vos enfants' },
                { icon: Clock, text: lang === 'en' ? 'Track attendance with secure QR codes' : 'Suivez la présence avec des codes QR sécurisés' },
                { icon: Star, text: lang === 'en' ? 'Read genuine reviews from other parents' : "Lisez les avis d'autres parents" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                    <item.icon size={18} />
                  </div>
                  <span className="text-sm text-navy-700 dark:text-navy-200">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Tutors */}
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-r from-gold-500 to-gold-600 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-950/20">
                  <GraduationCap size={24} className="text-navy-950" />
                </div>
                <h3 className="font-display text-xl font-bold text-navy-950">{t('benefitsForTutors')}</h3>
              </div>
            </div>
            <div className="space-y-3 p-6">
              {[
                { icon: Award, text: lang === 'en' ? 'Showcase your qualifications and get verified' : 'Mettez en valeur vos qualifications et faites-vous vérifier' },
                { icon: TrendingUp, text: lang === 'en' ? 'Set your own rates and availability' : 'Fixez vos tarifs et disponibilités' },
                { icon: Building2, text: lang === 'en' ? 'Receive booking requests from parents nearby' : 'Recevez des demandes de parents près de chez vous' },
                { icon: Star, text: lang === 'en' ? 'Build your reputation with parent reviews' : 'Construisez votre réputation avec les avis des parents' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold-50 text-gold-600 dark:bg-gold-900/20 dark:text-gold-400">
                    <item.icon size={18} />
                  </div>
                  <span className="text-sm text-navy-700 dark:text-navy-200">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 to-navy-950 p-8 text-center shadow-xl sm:p-12">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/10 blur-3xl" />
          <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-gold-500/5 blur-3xl" />
          <div className="relative z-10">
            <Quote className="mx-auto mb-4 h-8 w-8 text-gold-400/60" />
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {lang === 'en' ? 'Ready to find the right tutor?' : 'Prêt à trouver le bon tuteur?'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-navy-200">
              {lang === 'en'
                ? 'Join TUTOR237 today and give your child the confidence to excel.'
                : "Rejoignez TUTOR237 aujourd'hui et donnez à votre enfant la confiance pour exceller."}
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button onClick={onSignUp} className="btn-primary">
                {t('getStarted')}
                <ArrowRight size={18} />
              </button>
              <button onClick={onSignIn} className="btn-outline border-white/20 text-white hover:border-white/40 dark:border-white/20 dark:text-white">
                {t('signIn')}
              </button>
            </div>

            {/* WhatsApp join group */}
            <a
              href="https://chat.whatsapp.com/FDe0nEaj3JQLsrQNEUpgpq?s=cl&p=a&mlu=4&ilr=4"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-600 active:scale-95"
            >
              <MessageCircle size={18} />
              {lang === 'en' ? 'Join our WhatsApp Group' : 'Rejoindre le groupe WhatsApp'}
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-navy-100 dark:border-navy-800">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <Logo size="sm" />
            <div className="flex items-center gap-4">
              <a
                href="https://chat.whatsapp.com/FDe0nEaj3JQLsrQNEUpgpq?s=cl&p=a&mlu=4&ilr=4"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 transition-colors hover:text-emerald-700 dark:text-emerald-400"
              >
                <MessageCircle size={14} />
                {lang === 'en' ? 'Join WhatsApp Group' : 'Groupe WhatsApp'}
              </a>
              <p className="text-xs text-navy-400 dark:text-navy-500">
                © 2024 TUTOR237 — {t('slogan')}
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
