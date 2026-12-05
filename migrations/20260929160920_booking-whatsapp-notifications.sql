CREATE TABLE public.hotel_whatsapp_notification_deliveries (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	booking_reference TEXT NOT NULL,
	notification_type TEXT NOT NULL CHECK (notification_type = 'booking_payment_confirmation'),
	provider_event_id TEXT NOT NULL,
	whatsapp_opt_in BOOLEAN NOT NULL,
	whatsapp_opt_in_at TIMESTAMPTZ,
	consent_source TEXT NOT NULL,
	status TEXT NOT NULL CHECK (status IN ('processing', 'sent', 'skipped', 'failed')),
	attempt_count SMALLINT NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
	whatsapp_message_id TEXT,
	last_error_code TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT hotel_whatsapp_notification_booking_unique
		UNIQUE (booking_reference, notification_type),
	CONSTRAINT hotel_whatsapp_notification_consent_valid CHECK (
		NOT whatsapp_opt_in OR whatsapp_opt_in_at IS NOT NULL
	)
);

CREATE INDEX hotel_whatsapp_notification_status_idx
	ON public.hotel_whatsapp_notification_deliveries (status, updated_at);

ALTER TABLE public.hotel_whatsapp_notification_deliveries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hotel_whatsapp_notification_deliveries FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_hotel_whatsapp_payment_confirmation(
	p_booking_reference TEXT,
	p_provider_event_id TEXT,
	p_whatsapp_opt_in BOOLEAN,
	p_whatsapp_opt_in_at TIMESTAMPTZ
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
	was_claimed BOOLEAN;
	current_status TEXT;
BEGIN
	IF p_booking_reference IS NULL OR length(p_booking_reference) NOT BETWEEN 1 AND 80
		OR p_provider_event_id IS NULL OR length(p_provider_event_id) NOT BETWEEN 1 AND 200
		OR p_whatsapp_opt_in IS NULL
		OR (p_whatsapp_opt_in AND p_whatsapp_opt_in_at IS NULL) THEN
		RAISE EXCEPTION 'Invalid booking notification claim';
	END IF;

	IF NOT p_whatsapp_opt_in THEN
		INSERT INTO public.hotel_whatsapp_notification_deliveries (
			booking_reference,
			notification_type,
			provider_event_id,
			whatsapp_opt_in,
			consent_source,
			status
		)
		VALUES (
			p_booking_reference,
			'booking_payment_confirmation',
			p_provider_event_id,
			FALSE,
			'staah_booking_engine',
			'skipped'
		)
		ON CONFLICT (booking_reference, notification_type) DO NOTHING;

		RETURN 'skipped';
	END IF;

	INSERT INTO public.hotel_whatsapp_notification_deliveries (
		booking_reference,
		notification_type,
		provider_event_id,
		whatsapp_opt_in,
		whatsapp_opt_in_at,
		consent_source,
		status,
		attempt_count
	)
	VALUES (
		p_booking_reference,
		'booking_payment_confirmation',
		p_provider_event_id,
		TRUE,
		p_whatsapp_opt_in_at,
		'staah_booking_engine',
		'processing',
		1
	)
	ON CONFLICT (booking_reference, notification_type) DO UPDATE
	SET
		provider_event_id = EXCLUDED.provider_event_id,
		whatsapp_opt_in = TRUE,
		whatsapp_opt_in_at = EXCLUDED.whatsapp_opt_in_at,
		consent_source = EXCLUDED.consent_source,
		status = 'processing',
		attempt_count = public.hotel_whatsapp_notification_deliveries.attempt_count + 1,
		last_error_code = NULL,
		updated_at = NOW()
	WHERE
		public.hotel_whatsapp_notification_deliveries.status IN ('failed', 'skipped')
		OR (
			public.hotel_whatsapp_notification_deliveries.status = 'processing'
			AND public.hotel_whatsapp_notification_deliveries.updated_at <= NOW() - INTERVAL '15 minutes'
		)
	RETURNING TRUE INTO was_claimed;

	IF COALESCE(was_claimed, FALSE) THEN
		RETURN 'claimed';
	END IF;

	SELECT status
	INTO current_status
	FROM public.hotel_whatsapp_notification_deliveries
	WHERE booking_reference = p_booking_reference
		AND notification_type = 'booking_payment_confirmation';

	IF current_status = 'sent' THEN
		RETURN 'already_sent';
	END IF;

	RETURN 'in_progress';
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_hotel_whatsapp_payment_confirmation(
	p_booking_reference TEXT,
	p_whatsapp_message_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
	updated BOOLEAN;
BEGIN
	UPDATE public.hotel_whatsapp_notification_deliveries
	SET
		status = 'sent',
		whatsapp_message_id = p_whatsapp_message_id,
		last_error_code = NULL,
		updated_at = NOW()
	WHERE booking_reference = p_booking_reference
		AND notification_type = 'booking_payment_confirmation'
		AND status = 'processing'
		AND p_whatsapp_message_id IS NOT NULL
		AND length(p_whatsapp_message_id) BETWEEN 1 AND 255
	RETURNING TRUE INTO updated;

	RETURN COALESCE(updated, FALSE);
END;
$$;

CREATE OR REPLACE FUNCTION public.fail_hotel_whatsapp_payment_confirmation(
	p_booking_reference TEXT,
	p_error_code TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
	updated BOOLEAN;
BEGIN
	UPDATE public.hotel_whatsapp_notification_deliveries
	SET
		status = 'failed',
		last_error_code = CASE
			WHEN p_error_code IN ('configuration', 'unavailable', 'rejected') THEN p_error_code
			ELSE 'unavailable'
		END,
		updated_at = NOW()
	WHERE booking_reference = p_booking_reference
		AND notification_type = 'booking_payment_confirmation'
		AND status = 'processing'
	RETURNING TRUE INTO updated;

	RETURN COALESCE(updated, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_hotel_whatsapp_payment_confirmation(TEXT, TEXT, BOOLEAN, TIMESTAMPTZ)
	FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_hotel_whatsapp_payment_confirmation(TEXT, TEXT)
	FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fail_hotel_whatsapp_payment_confirmation(TEXT, TEXT)
	FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_hotel_whatsapp_payment_confirmation(TEXT, TEXT, BOOLEAN, TIMESTAMPTZ)
	TO project_admin;
GRANT EXECUTE ON FUNCTION public.complete_hotel_whatsapp_payment_confirmation(TEXT, TEXT)
	TO project_admin;
GRANT EXECUTE ON FUNCTION public.fail_hotel_whatsapp_payment_confirmation(TEXT, TEXT)
	TO project_admin;
