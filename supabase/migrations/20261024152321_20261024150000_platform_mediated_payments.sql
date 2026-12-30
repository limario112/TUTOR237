/*
# TUTOR237 Platform-Mediated Payments

Reworks the payments table to support platform-mediated payments:
- Parents pay the platform (with a 10% service fee on top of the tutor's rate)
- Admin controls paying tutors their share
- The app keeps the 10% service fee

## Changes to existing tables
- `payments` table: adds 4 new columns
  - `tutor_amount` (int, NOT NULL, default 0) — the amount owed to the tutor (session total minus 10% fee)
  - `app_fee` (int, NOT NULL, default 0) — the 10% service fee kept by the platform
  - `tutor_paid` (boolean, NOT NULL, default false) — whether admin has paid the tutor
  - `tutor_paid_at` (timestamptz, nullable) — when admin paid the tutor

## Security changes
- Adds admin UPDATE policy on payments so admin can mark tutor_paid
- Adds admin SELECT policy (already exists via is_admin check in select policy, but updated)
*/

-- Add new columns to payments table
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS tutor_amount int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS app_fee int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tutor_paid boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tutor_paid_at timestamptz;

-- Admin can update payments to mark tutor as paid
DROP POLICY IF EXISTS "payments_update_admin" ON public.payments;
CREATE POLICY "payments_update_admin" ON public.payments FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Admin can also insert payments (e.g., manual recording)
DROP POLICY IF EXISTS "payments_insert_admin" ON public.payments;
CREATE POLICY "payments_insert_admin" ON public.payments FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());
