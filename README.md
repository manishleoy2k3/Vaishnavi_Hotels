# The Vaishnavi Hotels

## Guest login and booking records

The `/account` page lets guests request an email OTP through InsForge or verify a mobile OTP through MSG91. After signing in, guests can see up to 50 bookings and the invoice records connected to their verified email address or E.164 mobile number. Email and phone OTPs are verified by their respective providers; OTP values are not stored by this application.

Email OTP sign-in uses InsForge's SSR cookies. The Next.js Proxy refreshes InsForge sessions on the home, hotel, and account routes, and `/api/auth/refresh` provides the SDK refresh endpoint so signed-in guests remain authenticated while navigating the site.

Signed-in email guests can open the initials menu to manage their profile and notification preferences. Name and notification choices are stored in the authenticated InsForge user profile; verified mobile numbers are saved server-side in `hotel_customer_contacts` only after SMS OTP verification. The current InsForge SDK does not support changing the verified sign-in email, so it is shown as read-only. Booking WhatsApp and WhatsApp marketing preferences are separate; the server records the marketing consent and withdrawal timestamps. Automated sends still require the corresponding provider configuration and consent.

The applied InsForge migration creates:

- `hotel_bookings` for reservation, guest, stay, and payment-summary fields.
- `hotel_payments` for provider payment references and statuses.
- `hotel_invoices` for invoice totals, issue dates, and an optional storage key.
- `phone_otp_rate_limits` for hashed-number OTP request throttling.
- `hotel_customer_contacts` for verified customer mobile numbers, readable only by their owner and writable only through the server-side verification action.

Customer database access is read-only and guarded by RLS. Booking and invoice writes must come from trusted server-side booking/payment workflows; browser-side inserts are deliberately denied. The site does not yet contain a booking checkout or PDF invoice generator, so existing reservations and invoice documents must be imported or written by those server-side workflows before they appear in the account.

### Configure local authentication

Copy `.env.example` to `.env.local`, then fill the values without committing `.env.local`:

```bash
cp .env.example .env.local
```

Use the InsForge URL and anon key for the currently selected backend. Keep `INSFORGE_API_KEY` and `INSFORGE_JWT_SECRET` server-only; never prefix them with `NEXT_PUBLIC_`. `OTP_RATE_LIMIT_SECRET` should be a random secret of your own for the rate-limit HMAC.

For production MSG91, configure:

- `SMS_OTP_PROVIDER=msg91`
- `MSG91_AUTH_KEY`
- `MSG91_TEMPLATE_ID` for a DLT-approved six-digit OTP template.

For local-only SMS testing, use `SMS_OTP_PROVIDER=mock` and set `SMS_OTP_MOCK_CODE` to a six-digit test value in `.env.local`. The mock provider refuses to run in production. Email OTP continues to use InsForge’s configured email-auth delivery.

### Test WhatsApp Cloud API sending

Set these server-only values in `.env.local`:

- `WHATSAPP_ACCESS_TOKEN`: Meta system-user access token with WhatsApp messaging permission.
- `WHATSAPP_PHONE_NUMBER_ID`: the sender number's Phone Number ID from WhatsApp Manager, not the visible phone number.
- `WHATSAPP_TEST_RECIPIENT`: one test recipient in E.164 format, such as `+919876543210`. The endpoint cannot send to other recipients.
- `WHATSAPP_TEST_SECRET`: a private random secret of at least 32 characters for the test endpoint.
- `WHATSAPP_GRAPH_API_VERSION`: optional; defaults to `v25.0`.
- `WHATSAPP_TEST_ENABLED`: only set to `true` if you deliberately need to enable this test endpoint in production. It is not needed locally.
- `WHATSAPP_BOOKING_TEMPLATE_NAME` and `WHATSAPP_BOOKING_TEMPLATE_LANGUAGE`: the exact approved booking-payment confirmation template name and language code in WhatsApp Manager.
- `WHATSAPP_MARKETING_TEMPLATE_NAME` and `WHATSAPP_MARKETING_TEMPLATE_LANGUAGE`: the exact approved promotional template name and language code in WhatsApp Manager.
- `STAAH_BOOKING_WEBHOOK_SECRET`: a private random secret of at least 32 characters. Configure the same value in STAAH as an `Authorization: Bearer <secret>` header.

The Meta app must be configured for WhatsApp Cloud API, and the recipient must be permitted by Meta for the app's current mode. For a normal free-form text message, the recipient must have opted in and opened a customer-service window by messaging the hotel's WhatsApp number in the previous 24 hours. Outside that window, Meta requires an approved message template.

After starting the local app yourself, send a test with an API client to `POST /api/notifications/whatsapp/test`, using the `Authorization: Bearer <WHATSAPP_TEST_SECRET>` header and JSON body `{"message":"This is a WhatsApp API test."}`. The server always sends to `WHATSAPP_TEST_RECIPIENT`; no recipient can be supplied in the request. A successful response means Meta accepted the request, not that the message was delivered. Delivery confirmation requires a WhatsApp messages webhook, which is not part of this test endpoint.

To test an approved positional-parameter booking or marketing template, call `POST /api/notifications/whatsapp/test-template` with the same bearer header. This route also sends only to `WHATSAPP_TEST_RECIPIENT`; choose `kind: "booking"` or `kind: "marketing"` to select the matching server-configured template. Supply body values in the exact placeholder order configured in Meta. For dynamic URL buttons, pass the variable **suffix** for each button index; the approved Meta template owns the fixed HTTPS URL prefix.

```json
{
  "kind": "marketing",
  "bodyParameters": [
    "Test Guest",
    "TEST-OFFER",
    "Deoghar, Jharkhand",
    "INR 2,500"
  ],
  "urlButtonParameters": [
    { "index": 0, "value": "test-payment-path" },
    { "index": 1, "value": "R.R.%20Baxi%20Road%2C%20Deoghar" }
  ]
}
```

Create/approve the template with positional placeholders supported by Meta (for example `{{1}}` through `{{4}}`) and configure its URL button prefixes in WhatsApp Manager. Never put a complete untrusted URL in a template button parameter. A test `payment` suffix is not a real payment link: production payment URLs must come from a verified booking/payment provider or a payment link created server-side. Marketing opt-in is stored separately from booking updates, but a consent-backed campaign sender/recipient queue is not yet enabled; do not turn this test endpoint into a bulk-send endpoint.

Never put the access token or test secret in client-side code, commit them, or send them in chat. Keep the test recipient and token in `.env.local` only.

### STAAH booking payment webhook

The callback URL is `https://<your-public-domain>/api/webhooks/staah/bookings`. It requires HTTPS and an `Authorization: Bearer <STAAH_BOOKING_WEBHOOK_SECRET>` header. This route accepts the normalized event below; the STAAH/SwiftIO provider must map its actual event payload to this shape and send a stable `event_id` when retrying an event:

```json
{
  "event_id": "provider-unique-event-id",
  "event_type": "booking.payment_captured",
  "booking": {
    "booking_reference": "VH-1001",
    "property_slug": "deoghar",
    "guest_name": "Guest Name",
    "guest_phone": "+919876543210",
    "room_name": "Deluxe Room",
    "check_in": "2026-10-10",
    "check_out": "2026-10-12",
    "total_amount_paise": 300000,
    "currency": "INR",
    "payment_status": "captured",
    "whatsapp_opt_in": true,
    "whatsapp_opt_in_at": "2026-09-29T10:00:00Z"
  }
}
```

The endpoint only sends for captured INR payments and an explicit WhatsApp opt-in with timestamp. It uses the hotel's own address and a Google Maps search link based on the selected property. In WhatsApp Manager, create and get approval for a **utility** template whose body uses these nine text parameters in order: guest name, booking reference, property name, room, check-in date, check-out date, paid amount, hotel address, map URL. For example: `Hi {{1}}, payment for booking {{2}} at {{3}} is confirmed. Room: {{4}}. Check-in: {{5}}, check-out: {{6}}. Paid: {{7}}. Hotel address: {{8}}. Map: {{9}}.` Set the matching template name and language in `.env.local` and deployment environment variables.

Before enabling this in STAAH, ask its support team to confirm that SwiftIO can: send a payment-captured webhook (not merely a booking-created event), set a custom Authorization header, provide a stable event ID, and include the fields above including the guest's recorded WhatsApp opt-in and consent timestamp. If it only supports a signature header or a different payload, the route must be adapted to that exact contract. If STAAH does not report payment capture, the payment provider must call a corresponding verified payment webhook instead. Do not substitute booking-created for payment-captured.

Apply the local migration `20260929160920_booking-whatsapp-notifications.sql` to the InsForge project before enabling the callback. The delivery ledger stores booking reference, consent evidence, attempt state, and Meta message ID, but not the raw webhook body or guest phone. `npm run test:booking-webhook` tests the normalized event contract. The current deployment is not connected to STAAH until its callback URL, auth header, event mapping, and template are configured.

The current `.env.local` must match the selected InsForge backend. When switching between the schema branch and its parent, update the URL and anon key before restarting Next.js.

## Run the site

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then choose **My bookings** to test the guest account page.

Production checks:

```bash
npm run lint
npm run test:phone-auth
npm run build
```

## Next.js resources

This project uses Next.js 16 with the App Router. See the [Next.js documentation](https://nextjs.org/docs) for framework features and deployment details.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
