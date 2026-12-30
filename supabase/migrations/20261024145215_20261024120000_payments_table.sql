/*
# TUTOR237 Payments Table

Creates a payments table to track mobile money payments (MTN, Orange Money)
linked to bookings.

## New Tables
- `payments`: Stores payment records for bookings.
  - `booking_id` → references bookings (CASCADE on delete)
  - `parent_id` → the parent who pays (defaults to auth.uid())
  - `tutor_id` → the tutor receiving payment
  - `amount` → total amount in FCFA
  - `payment_method` → 'mtn' or 'orange'
  - `phone_number` → mobile money phone number
  - `status` → 'pending', 'confirmed', 'failed', 'refunded'
  - `transaction_ref` → simulated transaction reference

## Security
- RLS enabled on payments.
- Both parent and tutor can SELECT (both parties).
- Only the parent can INSERT and UPDATE payments.
- Grants: SELECT to authenticated; INSERT, UPDATE to authenticated.
*/

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  parent_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount int NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('mtn', 'orange')),
  phone_number text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded')),
  transaction_ref text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_payments_booking ON public.payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_parent ON public.payments(parent_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);

GRANT SELECT ON public.payments TO authenticated;
GRANT INSERT, UPDATE ON public.payments TO authenticated;

DROP POLICY IF EXISTS "payments_select_parties" ON public.payments;
CREATE POLICY "payments_select_parties" ON public.payments FOR SELECT
  TO authenticated
  USING (parent_id = auth.uid() OR tutor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "payments_insert_parent" ON public.payments;
CREATE POLICY "payments_insert_parent" ON public.payments FOR INSERT
  TO authenticated WITH CHECK (parent_id = auth.uid());

DROP POLICY IF EXISTS "payments_update_parent" ON public.payments;
CREATE POLICY "payments_update_parent" ON public.payments FOR UPDATE
  TO authenticated
  USING (parent_id = auth.uid())
  WITH CHECK (parent_id = auth.uid());
