/*
# TUTOR237 RLS Policies

Adds row-level security policies to all TUTOR237 tables.

## Security Summary
- **Public read** (anon+authenticated): cities, subjects, approved tutor profiles, tutor subjects, qualifications, public reviews.
- **Owner-scoped**: profiles (own), tutor_profiles (own insert/update), students (own), bookings (both parties), notifications (own), reports (own), QR tokens (both parties), attendance (both parties), contracts (both parties).
- **Admin-only**: audit_logs, verification document review, report management, assessment updates.
- **Private**: verification_documents (owner + admin only).
- Helper function is_admin() checks the profiles table for admin role.

All policies use auth.uid() for ownership. Owner columns default to auth.uid().
*/

-- ============ CITIES ============
DROP POLICY IF EXISTS "cities_public_read" ON public.cities;
CREATE POLICY "cities_public_read" ON public.cities FOR SELECT
  TO anon, authenticated USING (true);

-- ============ SUBJECTS ============
DROP POLICY IF EXISTS "subjects_public_read" ON public.subjects;
CREATE POLICY "subjects_public_read" ON public.subjects FOR SELECT
  TO anon, authenticated USING (true);

-- ============ PROFILES ============
DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self" ON public.profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_self" ON public.profiles;
CREATE POLICY "profiles_update_self" ON public.profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ============ TUTOR_PROFILES ============
DROP POLICY IF EXISTS "tutor_profiles_select" ON public.tutor_profiles;
CREATE POLICY "tutor_profiles_select" ON public.tutor_profiles FOR SELECT
  TO anon, authenticated
  USING (verification_status = 'approved' OR user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "tutor_profiles_insert_own" ON public.tutor_profiles;
CREATE POLICY "tutor_profiles_insert_own" ON public.tutor_profiles FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "tutor_profiles_update_own" ON public.tutor_profiles;
CREATE POLICY "tutor_profiles_update_own" ON public.tutor_profiles FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ TUTOR_SUBJECTS ============
DROP POLICY IF EXISTS "tutor_subjects_select" ON public.tutor_subjects;
CREATE POLICY "tutor_subjects_select" ON public.tutor_subjects FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "tutor_subjects_insert_own" ON public.tutor_subjects;
CREATE POLICY "tutor_subjects_insert_own" ON public.tutor_subjects FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "tutor_subjects_delete_own" ON public.tutor_subjects;
CREATE POLICY "tutor_subjects_delete_own" ON public.tutor_subjects FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

-- ============ QUALIFICATIONS ============
DROP POLICY IF EXISTS "qualifications_select" ON public.qualifications;
CREATE POLICY "qualifications_select" ON public.qualifications FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "qualifications_insert_own" ON public.qualifications;
CREATE POLICY "qualifications_insert_own" ON public.qualifications FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "qualifications_update_own" ON public.qualifications;
CREATE POLICY "qualifications_update_own" ON public.qualifications FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "qualifications_delete_own" ON public.qualifications;
CREATE POLICY "qualifications_delete_own" ON public.qualifications FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

-- ============ VERIFICATION_DOCUMENTS ============
DROP POLICY IF EXISTS "verification_docs_select_own_admin" ON public.verification_documents;
CREATE POLICY "verification_docs_select_own_admin" ON public.verification_documents FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "verification_docs_insert_own" ON public.verification_documents;
CREATE POLICY "verification_docs_insert_own" ON public.verification_documents FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "verification_docs_update_admin" ON public.verification_documents;
CREATE POLICY "verification_docs_update_admin" ON public.verification_documents FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "verification_docs_delete_own" ON public.verification_documents;
CREATE POLICY "verification_docs_delete_own" ON public.verification_documents FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

-- ============ SUBJECT_ASSESSMENTS ============
DROP POLICY IF EXISTS "assessments_select_own_admin" ON public.subject_assessments;
CREATE POLICY "assessments_select_own_admin" ON public.subject_assessments FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "assessments_insert_own" ON public.subject_assessments;
CREATE POLICY "assessments_insert_own" ON public.subject_assessments FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.tutor_profiles WHERE id = tutor_profile_id AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "assessments_update_admin" ON public.subject_assessments;
CREATE POLICY "assessments_update_admin" ON public.subject_assessments FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ STUDENTS ============
DROP POLICY IF EXISTS "students_select_own" ON public.students;
CREATE POLICY "students_select_own" ON public.students FOR SELECT
  TO authenticated USING (parent_id = auth.uid());

DROP POLICY IF EXISTS "students_insert_own" ON public.students;
CREATE POLICY "students_insert_own" ON public.students FOR INSERT
  TO authenticated WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "students_update_own" ON public.students;
CREATE POLICY "students_update_own" ON public.students FOR UPDATE
  TO authenticated USING (parent_id = auth.uid()) WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "students_delete_own" ON public.students;
CREATE POLICY "students_delete_own" ON public.students FOR DELETE
  TO authenticated USING (parent_id = auth.uid());

-- ============ BOOKINGS ============
DROP POLICY IF EXISTS "bookings_select_parties" ON public.bookings;
CREATE POLICY "bookings_select_parties" ON public.bookings FOR SELECT
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "bookings_insert_parent" ON public.bookings;
CREATE POLICY "bookings_insert_parent" ON public.bookings FOR INSERT
  TO authenticated WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "bookings_update_parties" ON public.bookings;
CREATE POLICY "bookings_update_parties" ON public.bookings FOR UPDATE
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin())
  WITH CHECK (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

-- ============ ATTENDANCE_SESSIONS ============
DROP POLICY IF EXISTS "attendance_select_parties" ON public.attendance_sessions;
CREATE POLICY "attendance_select_parties" ON public.attendance_sessions FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND (parent_id = auth.uid() OR tutor_id = auth.uid()))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "attendance_insert_tutor" ON public.attendance_sessions;
CREATE POLICY "attendance_insert_tutor" ON public.attendance_sessions FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND tutor_id = auth.uid())
  );

DROP POLICY IF EXISTS "attendance_update_parties" ON public.attendance_sessions;
CREATE POLICY "attendance_update_parties" ON public.attendance_sessions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND (parent_id = auth.uid() OR tutor_id = auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.bookings WHERE id = booking_id AND (parent_id = auth.uid() OR tutor_id = auth.uid()))
  );

-- ============ QR_TOKENS ============
DROP POLICY IF EXISTS "qr_tokens_select_parties" ON public.qr_tokens;
CREATE POLICY "qr_tokens_select_parties" ON public.qr_tokens FOR SELECT
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid());

DROP POLICY IF EXISTS "qr_tokens_insert_parent" ON public.qr_tokens;
CREATE POLICY "qr_tokens_insert_parent" ON public.qr_tokens FOR INSERT
  TO authenticated WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "qr_tokens_update_parties" ON public.qr_tokens;
CREATE POLICY "qr_tokens_update_parties" ON public.qr_tokens FOR UPDATE
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid())
  WITH CHECK (parent_id = auth.uid() OR tutor_id = auth.uid());

-- ============ REVIEWS ============
DROP POLICY IF EXISTS "reviews_select_public" ON public.reviews;
CREATE POLICY "reviews_select_public" ON public.reviews FOR SELECT
  TO anon, authenticated
  USING (is_public = true OR parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reviews_insert_parent" ON public.reviews;
CREATE POLICY "reviews_insert_parent" ON public.reviews FOR INSERT
  TO authenticated WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "reviews_update_own" ON public.reviews;
CREATE POLICY "reviews_update_own" ON public.reviews FOR UPDATE
  TO authenticated USING (parent_id = auth.uid()) WITH CHECK (parent_id = auth.uid());

-- ============ CONTRACTS ============
DROP POLICY IF EXISTS "contracts_select_parties" ON public.contracts;
CREATE POLICY "contracts_select_parties" ON public.contracts FOR SELECT
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "contracts_insert_parent" ON public.contracts;
CREATE POLICY "contracts_insert_parent" ON public.contracts FOR INSERT
  TO authenticated WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "contracts_update_parties" ON public.contracts;
CREATE POLICY "contracts_update_parties" ON public.contracts FOR UPDATE
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid())
  WITH CHECK (parent_id = auth.uid() OR tutor_id = auth.uid());

-- ============ NOTIFICATIONS ============
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_insert_own" ON public.notifications;
CREATE POLICY "notifications_insert_own" ON public.notifications FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_own" ON public.notifications;
CREATE POLICY "notifications_delete_own" ON public.notifications FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- ============ REPORTS ============
DROP POLICY IF EXISTS "reports_select_own_admin" ON public.reports;
CREATE POLICY "reports_select_own_admin" ON public.reports FOR SELECT
  TO authenticated
  USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "reports_insert_own" ON public.reports;
CREATE POLICY "reports_insert_own" ON public.reports FOR INSERT
  TO authenticated WITH CHECK (reporter_id = auth.uid());

DROP POLICY IF EXISTS "reports_update_admin" ON public.reports;
CREATE POLICY "reports_update_admin" ON public.reports FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ AUDIT_LOGS ============
DROP POLICY IF EXISTS "audit_logs_admin_only" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_only" ON public.audit_logs FOR SELECT
  TO authenticated USING (public.is_admin());
