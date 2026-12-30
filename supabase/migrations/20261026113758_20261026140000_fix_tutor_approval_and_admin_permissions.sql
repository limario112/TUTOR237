/*
# Fix Tutor Approval + Admin Permissions Infrastructure

## What this does
1. Fixes the broken Accept/Reject button by adding an admin UPDATE policy on tutor_profiles (root cause: admins had no UPDATE policy, RLS silently blocked approval).
2. Adds SECURITY DEFINER function approve_tutor() with permission checks, document/assessment validation, audit logging, and tutor notification.
3. Adds admin_permissions table for granular per-admin permissions.
4. Adds is_super_admin(), has_admin_permission() helper functions.
5. Adds admin_role column to profiles.
6. Adds suspend_user, reactivate_user, promote_admin, revoke_admin functions.

## Tables
- admin_permissions — individual permission grants per admin user.

## Security
- RLS on admin_permissions (only super_admin can manage).
- SECURITY DEFINER functions restricted to authenticated.
- Audit logs recorded for all admin actions.
*/

-- ============ ADD admin_role COLUMN TO profiles ============
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS admin_role text CHECK (admin_role IN ('super_admin','admin'))
  DEFAULT NULL;

-- ============ ADMIN_PERMISSIONS TABLE (must exist before functions reference it) ============
CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission text NOT NULL,
  granted_by uuid REFERENCES public.profiles(id),
  granted_at timestamptz DEFAULT now(),
  UNIQUE(user_id, permission)
);
ALTER TABLE public.admin_permissions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_admin_permissions_user ON public.admin_permissions(user_id);
GRANT SELECT ON public.admin_permissions TO authenticated;

-- ============ IS_SUPER_ADMIN() HELPER ============
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND admin_role = 'super_admin'
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- ============ HAS_ADMIN_PERMISSION() HELPER ============
CREATE OR REPLACE FUNCTION public.has_admin_permission(p_permission text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.is_super_admin()
  OR EXISTS (
    SELECT 1 FROM public.admin_permissions
    WHERE user_id = auth.uid() AND permission = p_permission
  );
$$;
REVOKE EXECUTE ON FUNCTION public.has_admin_permission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_admin_permission(text) TO authenticated;

-- ============ UPDATE is_admin() ============
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND (role = 'admin' OR admin_role IS NOT NULL)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ============ ADMIN_PERMISSIONS POLICIES (after functions exist) ============
DROP POLICY IF EXISTS "admin_perms_select" ON public.admin_permissions;
CREATE POLICY "admin_perms_select" ON public.admin_permissions FOR SELECT
  TO authenticated USING (public.is_super_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS "admin_perms_insert_super" ON public.admin_permissions;
CREATE POLICY "admin_perms_insert_super" ON public.admin_permissions FOR INSERT
  TO authenticated WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "admin_perms_delete_super" ON public.admin_permissions;
CREATE POLICY "admin_perms_delete_super" ON public.admin_permissions FOR DELETE
  TO authenticated USING (public.is_super_admin());

-- ============ FIX: Admin UPDATE policy on tutor_profiles ============
DROP POLICY IF EXISTS "tutor_profiles_update_admin" ON public.tutor_profiles;
CREATE POLICY "tutor_profiles_update_admin" ON public.tutor_profiles FOR UPDATE
  TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============ APPROVE_TUTOR() FUNCTION ============
CREATE OR REPLACE FUNCTION public.approve_tutor(
  p_tutor_profile_id uuid,
  p_action text,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_tutor_profile RECORD;
  v_new_status text;
  v_doc_count int;
  v_assessment_count int;
BEGIN
  IF p_action NOT IN ('approved','rejected','under_review') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid action');
  END IF;

  IF NOT public.has_admin_permission('tutor_approve') THEN
    RETURN jsonb_build_object('success', false, 'error', 'You do not have permission to approve tutors');
  END IF;

  SELECT * INTO v_tutor_profile FROM public.tutor_profiles WHERE id = p_tutor_profile_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Tutor profile not found');
  END IF;

  IF p_action = 'approved' THEN
    SELECT count(*) INTO v_doc_count
    FROM public.verification_documents
    WHERE tutor_profile_id = p_tutor_profile_id
      AND document_type IN ('national_id','degree','photo');

    IF v_doc_count < 3 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Tutor has not uploaded all required documents (ID, diploma, photo)');
    END IF;

    SELECT count(DISTINCT subject_id) INTO v_assessment_count
    FROM public.subject_assessments
    WHERE tutor_profile_id = p_tutor_profile_id AND status = 'passed';

    IF v_assessment_count = 0 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Tutor has not passed any subject assessments');
    END IF;
  END IF;

  IF p_action = 'approved' AND v_tutor_profile.verification_status = 'approved' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Tutor is already approved');
  END IF;

  v_new_status := p_action;

  UPDATE public.tutor_profiles
  SET verification_status = v_new_status, updated_at = now()
  WHERE id = p_tutor_profile_id;

  INSERT INTO public.audit_logs (admin_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id,
    'tutor_' || p_action,
    'tutor_profile',
    p_tutor_profile_id,
    jsonb_build_object(
      'tutor_user_id', v_tutor_profile.user_id,
      'previous_status', v_tutor_profile.verification_status,
      'new_status', v_new_status,
      'reason', p_reason
    )
  );

  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (
    v_tutor_profile.user_id,
    'verification_update',
    CASE p_action
      WHEN 'approved' THEN 'Your tutor application has been approved!'
      WHEN 'rejected' THEN 'Your tutor application has been rejected'
      ELSE 'Your application is under review'
    END,
    COALESCE(p_reason, CASE p_action
      WHEN 'approved' THEN 'Congratulations! You are now a verified tutor on TUTOR237.'
      WHEN 'rejected' THEN 'Your application was not approved. Please review the requirements and try again.'
      ELSE 'An administrator is reviewing your application.'
    END)
  );

  RETURN jsonb_build_object('success', true, 'status', v_new_status);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.approve_tutor(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_tutor(uuid, text, text) TO authenticated;

-- ============ SUSPEND_USER() FUNCTION ============
CREATE OR REPLACE FUNCTION public.suspend_user(p_user_id uuid, p_reason text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_target RECORD;
BEGIN
  IF NOT public.has_admin_permission('user_manage') THEN
    RETURN jsonb_build_object('success', false, 'error', 'You do not have permission to manage users');
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'User not found');
  END IF;
  IF v_target.admin_role = 'super_admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot suspend a Super Administrator');
  END IF;

  UPDATE public.profiles SET status = 'suspended', updated_at = now() WHERE id = p_user_id;

  INSERT INTO public.audit_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'user_suspend', 'profile', p_user_id, jsonb_build_object('reason', p_reason));

  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (p_user_id, 'account_suspended', 'Account Suspended',
    COALESCE(p_reason, 'Your account has been suspended. Please contact support.'));

  RETURN jsonb_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.suspend_user(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.suspend_user(uuid, text) TO authenticated;

-- ============ REACTIVATE_USER() FUNCTION ============
CREATE OR REPLACE FUNCTION public.reactivate_user(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
BEGIN
  IF NOT public.has_admin_permission('user_manage') THEN
    RETURN jsonb_build_object('success', false, 'error', 'You do not have permission to manage users');
  END IF;

  UPDATE public.profiles SET status = 'active', updated_at = now() WHERE id = p_user_id;

  INSERT INTO public.audit_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'user_reactivate', 'profile', p_user_id, '{}'::jsonb);

  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (p_user_id, 'account_reactivated', 'Account Reactivated', 'Your account has been reactivated.');

  RETURN jsonb_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reactivate_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reactivate_user(uuid) TO authenticated;

-- ============ PROMOTE_ADMIN() FUNCTION ============
CREATE OR REPLACE FUNCTION public.promote_admin(p_user_id uuid, p_permissions text[] DEFAULT '{}')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_target RECORD;
  v_perm text;
BEGIN
  IF NOT public.is_super_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only the Super Administrator can promote admins');
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'User not found');
  END IF;
  IF v_target.admin_role = 'super_admin' THEN
    RETURN jsonb_build_object('success', false, 'error', 'User is already a Super Administrator');
  END IF;

  UPDATE public.profiles SET role = 'admin', admin_role = 'admin', updated_at = now() WHERE id = p_user_id;

  DELETE FROM public.admin_permissions WHERE user_id = p_user_id;

  FOREACH v_perm IN ARRAY p_permissions LOOP
    INSERT INTO public.admin_permissions (user_id, permission, granted_by)
    VALUES (p_user_id, v_perm, v_admin_id)
    ON CONFLICT (user_id, permission) DO NOTHING;
  END LOOP;

  INSERT INTO public.audit_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'admin_promote', 'profile', p_user_id,
    jsonb_build_object('permissions', p_permissions));

  INSERT INTO public.notifications (user_id, type, title, body)
  VALUES (p_user_id, 'admin_promoted', 'Administrator Access Granted',
    'You have been promoted to administrator. Please review your assigned permissions.');

  RETURN jsonb_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.promote_admin(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.promote_admin(uuid, text[]) TO authenticated;

-- ============ REVOKE_ADMIN() FUNCTION ============
CREATE OR REPLACE FUNCTION public.revoke_admin(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_target RECORD;
  v_super_count int;
BEGIN
  IF NOT public.is_super_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only the Super Administrator can revoke admin access');
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'User not found');
  END IF;
  IF v_target.admin_role = 'super_admin' THEN
    SELECT count(*) INTO v_super_count FROM public.profiles WHERE admin_role = 'super_admin';
    IF v_super_count <= 1 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Cannot remove the last Super Administrator');
    END IF;
  END IF;

  UPDATE public.profiles SET admin_role = NULL, role = 'parent', updated_at = now() WHERE id = p_user_id;
  DELETE FROM public.admin_permissions WHERE user_id = p_user_id;

  INSERT INTO public.audit_logs (admin_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'admin_revoke', 'profile', p_user_id, '{}'::jsonb);

  RETURN jsonb_build_object('success', true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.revoke_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_admin(uuid) TO authenticated;

-- ============ GRANTS ============
GRANT INSERT ON public.audit_logs TO authenticated;
GRANT INSERT ON public.notifications TO authenticated;
GRANT INSERT ON public.admin_permissions TO authenticated;
GRANT UPDATE ON public.profiles TO authenticated;
GRANT DELETE ON public.admin_permissions TO authenticated;
