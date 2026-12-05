CREATE TABLE public.hotel_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference TEXT NOT NULL UNIQUE,
  property_slug TEXT NOT NULL CHECK (property_slug IN ('deoghar', 'buxar')),
  room_name TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  adults SMALLINT NOT NULL CHECK (adults > 0),
  children SMALLINT NOT NULL DEFAULT 0 CHECK (children >= 0),
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'partially_paid', 'paid', 'refunded')),
  total_amount_paise BIGINT NOT NULL CHECK (total_amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT hotel_bookings_dates_valid CHECK (check_out > check_in)
);

CREATE INDEX hotel_bookings_guest_email_idx
  ON public.hotel_bookings (LOWER(guest_email));
CREATE INDEX hotel_bookings_guest_phone_idx
  ON public.hotel_bookings (guest_phone);
CREATE INDEX hotel_bookings_created_at_idx
  ON public.hotel_bookings (created_at DESC);

CREATE TABLE public.hotel_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.hotel_bookings(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL CHECK (provider IN ('razorpay', 'offline')),
  provider_payment_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('authorized', 'captured', 'failed', 'refunded')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT hotel_payments_provider_ref_unique UNIQUE (provider, provider_payment_id)
);

CREATE INDEX hotel_payments_booking_id_idx ON public.hotel_payments (booking_id);

CREATE TABLE public.hotel_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.hotel_bookings(id) ON DELETE RESTRICT,
  payment_id UUID REFERENCES public.hotel_payments(id) ON DELETE RESTRICT,
  invoice_number TEXT NOT NULL UNIQUE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  tax_paise BIGINT NOT NULL CHECK (tax_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise = subtotal_paise + tax_paise),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  pdf_storage_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX hotel_invoices_booking_id_idx ON public.hotel_invoices (booking_id);

ALTER TABLE public.hotel_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "customers can read bookings for verified contact"
  ON public.hotel_bookings
  FOR SELECT
  TO authenticated
  USING (
    (
      NULLIF(auth.jwt() ->> 'email', '') IS NOT NULL
      AND LOWER(guest_email) = LOWER(auth.jwt() ->> 'email')
    )
    OR (
      NULLIF(auth.jwt() ->> 'phone', '') IS NOT NULL
      AND guest_phone = auth.jwt() ->> 'phone'
    )
  );

CREATE POLICY "customers can read payments for their bookings"
  ON public.hotel_payments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.hotel_bookings AS booking
      WHERE booking.id = hotel_payments.booking_id
    )
  );

CREATE POLICY "customers can read invoices for their bookings"
  ON public.hotel_invoices
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.hotel_bookings AS booking
      WHERE booking.id = hotel_invoices.booking_id
    )
  );

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.hotel_bookings, public.hotel_payments, public.hotel_invoices TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.hotel_bookings, public.hotel_payments, public.hotel_invoices FROM anon, authenticated;

CREATE TABLE public.phone_otp_rate_limits (
  phone_hash TEXT PRIMARY KEY CHECK (phone_hash ~ '^[0-9a-f]{64}$'),
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count SMALLINT NOT NULL CHECK (request_count BETWEEN 1 AND 3),
  last_requested_at TIMESTAMPTZ NOT NULL
);

ALTER TABLE public.phone_otp_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.phone_otp_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_phone_otp_limit(p_phone_hash TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  allowed BOOLEAN;
BEGIN
  IF p_phone_hash !~ '^[0-9a-f]{64}$' THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.phone_otp_rate_limits AS limits (
    phone_hash,
    window_started_at,
    request_count,
    last_requested_at
  )
  VALUES (p_phone_hash, NOW(), 1, NOW())
  ON CONFLICT (phone_hash) DO UPDATE
  SET
    window_started_at = CASE
      WHEN limits.window_started_at <= NOW() - INTERVAL '1 hour' THEN NOW()
      ELSE limits.window_started_at
    END,
    request_count = CASE
      WHEN limits.window_started_at <= NOW() - INTERVAL '1 hour' THEN 1
      ELSE limits.request_count + 1
    END,
    last_requested_at = NOW()
  WHERE
    (
      limits.window_started_at <= NOW() - INTERVAL '1 hour'
      OR limits.request_count < 3
    )
    AND limits.last_requested_at <= NOW() - INTERVAL '30 seconds'
  RETURNING TRUE INTO allowed;

  RETURN COALESCE(allowed, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.consume_phone_otp_limit(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_phone_otp_limit(TEXT) TO project_admin;