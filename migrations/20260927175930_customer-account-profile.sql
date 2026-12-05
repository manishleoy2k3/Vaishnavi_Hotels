CREATE TABLE public.hotel_customer_contacts (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL CHECK (phone_number ~ '^\+[1-9][0-9]{7,14}$'),
  phone_verified_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.hotel_customer_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "customers can read their verified contact"
  ON public.hotel_customer_contacts
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.hotel_customer_contacts FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.hotel_customer_contacts TO authenticated;

CREATE OR REPLACE FUNCTION public.save_verified_customer_phone(
  p_user_id UUID,
  p_phone_number TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF p_user_id IS NULL OR p_phone_number !~ '^\+[1-9][0-9]{7,14}$' THEN
    RAISE EXCEPTION 'Invalid verified customer contact';
  END IF;

  INSERT INTO public.hotel_customer_contacts (
    user_id,
    phone_number,
    phone_verified_at,
    updated_at
  )
  VALUES (p_user_id, p_phone_number, NOW(), NOW())
  ON CONFLICT (user_id) DO UPDATE
  SET
    phone_number = EXCLUDED.phone_number,
    phone_verified_at = EXCLUDED.phone_verified_at,
    updated_at = EXCLUDED.updated_at;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.save_verified_customer_phone(UUID, TEXT)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_verified_customer_phone(UUID, TEXT)
  TO project_admin;