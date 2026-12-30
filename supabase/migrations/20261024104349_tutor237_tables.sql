/*
# TUTOR237 Schema — Tables and Seed Data

Creates all core tables for the TUTOR237 tutoring marketplace.
Policies are added in a separate follow-up migration.

## New Tables
- profiles, cities, subjects, tutor_profiles, tutor_subjects, qualifications
- verification_documents, subject_assessments, students, bookings
- attendance_sessions, qr_tokens, reviews, contracts
- notifications, reports, audit_logs

## Notes
- All tables have RLS enabled but policies come in the next migration.
- Grants are included here so the Data API can reach the tables.
- is_admin() helper function is defined after profiles exists.
*/

-- ============ CITIES ============
CREATE TABLE IF NOT EXISTS public.cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.cities TO anon, authenticated;

-- ============ SUBJECTS ============
CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  name_fr text,
  category text NOT NULL DEFAULT 'General',
  icon text DEFAULT 'BookOpen',
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.subjects TO anon, authenticated;

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('parent','tutor','admin')),
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  avatar_url text,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','fr')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deactivated')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

-- ============ HELPER: is_admin() ============
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============ TUTOR_PROFILES ============
CREATE TABLE IF NOT EXISTS public.tutor_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  bio text,
  experience_years int DEFAULT 0,
  teaching_methods text[] NOT NULL DEFAULT '{}',
  teaching_languages text[] NOT NULL DEFAULT '{}',
  service_area text,
  city_id uuid REFERENCES public.cities(id),
  hourly_rate_min int NOT NULL DEFAULT 2000,
  hourly_rate_max int NOT NULL DEFAULT 5000,
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','under_review','approved','rejected')),
  is_featured boolean NOT NULL DEFAULT false,
  rating_avg numeric(3,2) DEFAULT 0,
  rating_count int DEFAULT 0,
  completed_sessions int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.tutor_profiles ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_tutor_profiles_user ON public.tutor_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_tutor_profiles_verification ON public.tutor_profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_tutor_profiles_city ON public.tutor_profiles(city_id);
GRANT SELECT ON public.tutor_profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.tutor_profiles TO authenticated;

-- ============ TUTOR_SUBJECTS ============
CREATE TABLE IF NOT EXISTS public.tutor_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_profile_id uuid NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(tutor_profile_id, subject_id)
);
ALTER TABLE public.tutor_subjects ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_tutor_subjects_profile ON public.tutor_subjects(tutor_profile_id);
CREATE INDEX IF NOT EXISTS idx_tutor_subjects_subject ON public.tutor_subjects(subject_id);
GRANT SELECT ON public.tutor_subjects TO anon, authenticated;
GRANT INSERT, DELETE ON public.tutor_subjects TO authenticated;

-- ============ QUALIFICATIONS ============
CREATE TABLE IF NOT EXISTS public.qualifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_profile_id uuid NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  degree text NOT NULL,
  institution text NOT NULL,
  year int,
  description text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.qualifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_qualifications_profile ON public.qualifications(tutor_profile_id);
GRANT SELECT ON public.qualifications TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.qualifications TO authenticated;

-- ============ VERIFICATION_DOCUMENTS ============
CREATE TABLE IF NOT EXISTS public.verification_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_profile_id uuid NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  document_type text NOT NULL CHECK (document_type IN ('national_id','passport','degree','certificate','photo')),
  file_url text NOT NULL,
  file_name text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_notes text,
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_verification_docs_profile ON public.verification_documents(tutor_profile_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.verification_documents TO authenticated;

-- ============ SUBJECT_ASSESSMENTS ============
CREATE TABLE IF NOT EXISTS public.subject_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_profile_id uuid NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  score int NOT NULL,
  max_score int NOT NULL DEFAULT 100,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','passed','failed')),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.subject_assessments ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_assessments_profile ON public.subject_assessments(tutor_profile_id);
GRANT SELECT, INSERT, UPDATE ON public.subject_assessments TO authenticated;

-- ============ STUDENTS ============
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  date_of_birth date,
  school_level text NOT NULL DEFAULT 'primary' CHECK (school_level IN ('nursery','primary','secondary','university')),
  school_name text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_students_parent ON public.students(parent_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;

-- ============ BOOKINGS ============
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_profile_id uuid NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  teaching_method text NOT NULL CHECK (teaching_method IN ('home','online')),
  session_date date NOT NULL,
  session_time time NOT NULL,
  duration_hours int NOT NULL DEFAULT 1 CHECK (duration_hours > 0 AND duration_hours <= 4),
  hourly_rate int NOT NULL DEFAULT 3000,
  city_id uuid REFERENCES public.cities(id),
  location_address text,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','completed','cancelled')),
  parent_accepted boolean NOT NULL DEFAULT false,
  tutor_accepted boolean NOT NULL DEFAULT false,
  cancelled_by uuid REFERENCES public.profiles(id),
  cancelled_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_bookings_parent ON public.bookings(parent_id);
CREATE INDEX IF NOT EXISTS idx_bookings_tutor ON public.bookings(tutor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON public.bookings(session_date);
GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;

-- ============ ATTENDANCE_SESSIONS ============
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  checked_in_at timestamptz,
  checked_in_by uuid REFERENCES public.profiles(id),
  parent_confirmed boolean NOT NULL DEFAULT false,
  parent_confirmed_at timestamptz,
  session_duration_minutes int,
  notes text,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_attendance_booking ON public.attendance_sessions(booking_id);
GRANT SELECT, INSERT, UPDATE ON public.attendance_sessions TO authenticated;

-- ============ QR_TOKENS ============
CREATE TABLE IF NOT EXISTS public.qr_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  parent_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  used boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.qr_tokens ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_qr_tokens_token ON public.qr_tokens(token);
CREATE INDEX IF NOT EXISTS idx_qr_tokens_booking ON public.qr_tokens(booking_id);
GRANT SELECT, INSERT, UPDATE ON public.qr_tokens TO authenticated;

-- ============ REVIEWS ============
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  parent_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_profile_id uuid NOT NULL REFERENCES public.tutor_profiles(id) ON DELETE CASCADE,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_reviews_tutor ON public.reviews(tutor_profile_id);
CREATE INDEX IF NOT EXISTS idx_reviews_booking ON public.reviews(booking_id);
GRANT SELECT, INSERT, UPDATE ON public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE ON public.reviews TO authenticated;

-- ============ CONTRACTS ============
CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  parent_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  terms_text text NOT NULL,
  hourly_rate int NOT NULL,
  cancellation_rules text,
  parent_signed boolean NOT NULL DEFAULT false,
  tutor_signed boolean NOT NULL DEFAULT false,
  parent_signed_at timestamptz,
  tutor_signed_at timestamptz,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_contracts_booking ON public.contracts(booking_id);
GRANT SELECT, INSERT, UPDATE ON public.contracts TO authenticated;

-- ============ NOTIFICATIONS ============
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  data jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;

-- ============ REPORTS ============
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('complaint','incident','tutor_report','parent_report','other')),
  subject text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','under_review','resolved','dismissed')),
  admin_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;

-- ============ AUDIT_LOGS ============
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_audit_admin ON public.audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs(created_at);
GRANT SELECT ON public.audit_logs TO authenticated;

-- ============ SEED: CITIES ============
INSERT INTO public.cities (name, region, sort_order) VALUES
  ('Douala', 'Littoral', 1),
  ('Yaoundé', 'Centre', 2),
  ('Bamenda', 'North-West', 3),
  ('Buea', 'South-West', 4),
  ('Kribi', 'South', 5),
  ('Limbe', 'South-West', 6),
  ('Garoua', 'North', 7),
  ('Maroua', 'Far North', 8),
  ('Bafoussam', 'West', 9),
  ('Ngaoundéré', 'Adamaoua', 10)
ON CONFLICT DO NOTHING;

-- ============ SEED: SUBJECTS ============
INSERT INTO public.subjects (name, name_fr, category, icon, sort_order) VALUES
  ('Mathematics', 'Mathématiques', 'Sciences', 'Calculator', 1),
  ('Physics', 'Physique', 'Sciences', 'Atom', 2),
  ('Chemistry', 'Chimie', 'Sciences', 'FlaskConical', 3),
  ('Biology', 'Biologie', 'Sciences', 'Dna', 4),
  ('English Language', 'Anglais', 'Languages', 'Languages', 5),
  ('French Language', 'Français', 'Languages', 'Languages', 6),
  ('Geography', 'Géographie', 'Humanities', 'Globe', 7),
  ('History', 'Histoire', 'Humanities', 'Scroll', 8),
  ('Civics', 'Éducation Civique', 'Humanities', 'Landmark', 9),
  ('Economics', 'Économie', 'Social Sciences', 'TrendingUp', 10),
  ('Computer Science', 'Informatique', 'Technology', 'Laptop', 11),
  ('General Science', 'Sciences Générales', 'Sciences', 'Beaker', 12),
  ('English Literature', 'Littérature Anglaise', 'Languages', 'BookOpen', 13),
  ('Religious Studies', 'Sciences Religieuses', 'Humanities', 'Church', 14),
  ('Commerce', 'Commerce', 'Social Sciences', 'ShoppingBag', 15),
  ('Accounting', 'Comptabilité', 'Social Sciences', 'Calculator', 16),
  ('Geology', 'Géologie', 'Sciences', 'Mountain', 17),
  ('Philosophy', 'Philosophie', 'Humanities', 'Brain', 18),
  ('Spanish', 'Espagnol', 'Languages', 'Languages', 19),
  ('German', 'Allemand', 'Languages', 'Languages', 20)
ON CONFLICT DO NOTHING;
