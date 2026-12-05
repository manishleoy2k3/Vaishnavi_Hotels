# Master Build Prompt: The Vaishnavi Hotels

You are a senior product designer, full-stack TypeScript engineer, hospitality-booking architect, security engineer. Build a production-ready dynamic Professional Looking hotel website and booking platform for **The Vaishnavi Hotels**, a two-property hospitality brand operating in Deoghar, Jharkhand and Buxar, Bihar.

Use the supplied content file `Vaishnavi_Hotel_Website_contents.md` as the source of truth for copy, room descriptions, amenities, addresses, phone numbers, email addresses, SEO titles, and meta descriptions. Use `Vaishnavi_Hotel_Mockup1.jpeg` and `Vaishnavi_Hotel_Mockup2.jpeg` as visual direction only. Use the attached `public_html/` folder as the legacy implementation and image source to audit, curate, and migrate. Do not reproduce mockup text as an image. All important content must remain editable and accessible HTML.

## Product Goal

Create a polished, mobile-first hotel website that lets visitors:

- Discover both hotels from single home page.
- Explore each property's rooms, facilities, dining, gallery, offers, location, and contact details independently from their respective pages.
- Search live room availability by property, dates, guests, and room type.
- Reserve one or more rooms with reliable inventory protection.
- Pay online through an Indian payment gateway.
- Sign in using mobile OTP and view bookings, download invoices as pdf, payment status, and cancellation status.
- Receive booking confirmations and updates through WhatsApp, with explicit opt-in.
- Contact the relevant hotel manager directly through WhatsApp or phone.
- Site should have a Booking Engine integration which will show process from other agragators like Bookings.com, Agoda and similar portals. It was done using the below script code in my previous site:
<script src="https://www.swiftbook.io/plugin/js/booking-service.min.js" id="propInfo" propertyid="903MjEIxmh8DXWLK8pOBJ0pi495jLO2hWwTXHVJkJGSe4DkaC881MTc=" cal-rendererId="quickbook-widget" JDRN="Y"></script><div id="quickbook-widget"></div>
- Admin login should have facility to upload images of all festivals to show customer engagements

Also build a secure hotel-manager area for authorized staff to manage reservations, room inventory, rates, blackout dates, offers, booking status, invoices, and customer communication logs.

## Recommended Technology Stack

Use this stack unless there is a clear technical reason to change it:

### Frontend and Web Application

- Next.js with App Router and TypeScript.
- React Server Components by default; client components only for interactive booking, filtering, forms, date pickers, payment status, and account screens.
- Tailwind CSS with a small set of reusable UI primitives. Use an existing accessible component library such as shadcn/ui where useful.
- Use a purposeful premium hospitality visual system: warm ivory, charcoal, deep green, muted gold, and natural photography. Avoid generic purple SaaS styling.
- Use `next/image`, responsive image sizes, lazy loading, keyboard navigation, semantic landmarks, and WCAG 2.2 AA contrast.
- Use Zod for form and API boundary validation.

### Backend and Domain Layer

- TypeScript modular monolith initially, using NestJS or a clearly separated Next.js server/domain layer. Prefer NestJS if the project needs an independently scalable manager API and webhook workers.
- Domain modules: properties, room types, inventory, rates, availability, reservations, guests, payments, invoices, OTP authentication, notifications, offers, CMS content, and audit logs.
- REST or typed RPC APIs with OpenAPI documentation. Keep payment and booking business rules on the server.
- Use an idempotency key for every booking creation and payment-related command.

### Database and State

- PostgreSQL as the source of truth.
- Prisma ORM with migrations and strict TypeScript types.
- Redis for short-lived OTP challenges, rate limiting, availability cache, booking/payment locks, and background-job coordination. Never use Redis as the permanent booking ledger.
- Store all timestamps in UTC and render in `Asia/Kolkata`.
- Use database transactions and row-level locking or an equivalent exclusion strategy to prevent overbooking.

### Authentication and Authorization

- Mobile OTP authentication with a provider abstraction. Production provider can be MSG91, 2Factor, or another compliant Indian SMS provider.
- Do not store OTP values in plaintext. Store a hash, expiry, attempt count, consumed timestamp, and request metadata.
- Use secure, HTTP-only, SameSite cookies for sessions. Never expose provider secrets to the browser.
- Roles: customer, hotel_manager, hotel_staff, finance_admin, content_admin, and platform_admin.
- Scope hotel-manager permissions to assigned properties. Record sensitive actions in an immutable audit log.

### Payments and Invoicing

- Use Razorpay as the initial Indian payment gateway behind a `PaymentGateway` interface so another provider can be added later.
- Create the server-side order before payment. Verify the signature server-side. Treat webhook events as authoritative after signature verification.
- Make payment webhooks idempotent and persist the raw event identifier and processing result.
- Support payment states: pending, authorized, captured, failed, refunded, partially_refunded, and disputed where applicable.
- Generate a unique invoice number after the reservation/payment rules allow it. Store invoice metadata and render a downloadable PDF from server-side data.
- Never trust price, availability, tax, discount, or room totals sent by the browser. Recalculate all totals on the server.

### WhatsApp and Notifications

- Use the WhatsApp Business Cloud API through a notification adapter.
- Use approved message templates for booking confirmation, payment confirmation, reminder, modification, cancellation, and manager handoff.
- Persist notification attempts, provider message IDs, delivery status, failures, and opt-in state.
- Provide click-to-WhatsApp links for each property, but do not expose private booking data in a URL.
- Provide email as a secondary notification channel.

### Media and Hosting

- Store images in Azure Blob Storage, Cloudflare R2, or S3-compatible object storage; store only metadata and URLs in PostgreSQL.
- Use a CDN and image transformations.
- Recommended Azure deployment: Azure Container Apps or App Service for the web/API, Azure Database for PostgreSQL Flexible Server, Azure Cache for Redis, Blob Storage, Key Vault, and Application Insights. Use managed identity where supported.
- For a simpler first deployment, use Vercel for the web, managed PostgreSQL, Redis, object storage, and a managed worker host. Keep the application portable.

### Testing and Operations

- Vitest or Jest for domain/unit tests.
- Playwright for browser journeys.
- Contract tests for payment and WhatsApp adapters using mocked provider responses.
- Testcontainers or a disposable PostgreSQL/Redis environment for integration tests.
- Structured JSON logs, correlation IDs, error monitoring, health checks, metrics, and webhook replay tooling.
- CI must run typecheck, lint, unit tests, integration tests, build, and Playwright smoke tests.

## Information Architecture

### Public Routes

- `/` home page showing both hotels.
- `/hotels/deoghar` and `/hotels/buxar` property pages.
- `/rooms` and property-filtered room listings.
- `/rooms/[roomTypeSlug]` room detail pages.
- `/dining`, `/facilities`, `/experiences`, `/offers`, `/gallery`, `/contact`.
- `/booking/search` availability search.
- `/booking/rooms` room selection.
- `/booking/guest` guest details and OTP sign-in.
- `/booking/review` price breakdown, policies, and consent.
- `/booking/payment` payment initiation and result handling.
- `/booking/confirmation/[bookingReference]` confirmation page.

### Customer Routes

- `/account` upcoming and past bookings.
- `/account/bookings/[bookingReference]` booking details and status.
- `/account/invoices/[invoiceId]` invoice view/download.
- `/account/profile` mobile and basic profile details.

### Manager Routes

- `/manager` dashboard.
- `/manager/reservations` reservation search, filters, status updates, and manual bookings.
- `/manager/calendar` occupancy and inventory calendar.
- `/manager/room-types`, `/manager/rates`, `/manager/blackouts`.
- `/manager/properties`, `/manager/offers`, `/manager/content`.
- `/manager/invoices`, `/manager/notifications`, `/manager/audit-log`.

## Core Booking Rules

1. A search includes property, check-in date, check-out date, adults, children, and optional room type.
2. Check-out must be after check-in; define the maximum advance booking window and minimum/maximum stay in configuration.
3. Availability is calculated per property and room type from sellable inventory minus confirmed reservations and active holds.
4. A temporary hold has a short expiry, is visible in the database, and is released automatically when expired.
5. Booking creation must be transaction-safe and idempotent.
6. Recalculate room rate, taxes, fees, discounts, deposit, and final total on the server.
7. Do not mark a booking confirmed solely because the browser returned from a payment page. Confirm only after verified payment status or an explicitly configured pay-at-hotel flow.
8. Every reservation has a human-readable booking reference that is not a database ID.
9. Capture guest consent for terms, cancellation policy, privacy policy, marketing, and WhatsApp notifications separately.
10. Support configurable cancellation and refund policies per property, rate plan, or room type.
11. Keep a complete status history for reservations and payments.

## Minimum Data Model

Create migrations and seed only development/demo data when requested. At minimum include:

- `Property`: slug, name, address, phone, email, latitude, longitude, description, active.
- `RoomType`: property, slug, name, description, occupancy, area, bed configuration, amenities, images, active.
- `RatePlan`: room type, name, refundable flag, cancellation policy, meal plan, active.
- `InventoryDay`: room type, business date, total units, sellable units, stop-sell flag.
- `Reservation`: booking reference, property, customer, dates, guest counts, status, totals, currency, source, policy snapshot.
- `ReservationRoom`: reservation, room type, rate plan, quantity, nightly rate snapshot, tax snapshot.
- `InventoryHold`: reservation/session reference, room type, date range, quantity, expires at, status.
- `Customer`: mobile, normalized mobile, name, email, WhatsApp opt-in, marketing opt-in.
- `OtpChallenge`: mobile, purpose, hash, expires at, attempts, consumed at, provider reference.
- `Payment`: reservation, gateway, order ID, payment ID, amount, status, verified at, raw event reference.
- `Invoice`: reservation, invoice number, tax fields, totals, PDF URL, issued at.
- `Notification`: reservation/customer, channel, template, destination, provider message ID, status, error, sent at.
- `Offer`: property scope, code, validity, discount rules, usage limits, active.
- `AuditLog`: actor, action, entity, entity ID, before/after metadata, timestamp, IP metadata.

Add proper indexes and unique constraints for booking references, invoice numbers, provider event IDs, mobile numbers, slugs, and date/property/room-type lookups.

## Home Page and Visual Direction

Build the home page around the supplied mockups:

- Header with the Vaishnavi Hotels identity, property navigation, rooms, dining, gallery, contact, and a strong `Book Now` action.
- Hero section with a real hotel image, concise brand message, primary booking CTA, and secondary WhatsApp CTA.
- A property selector presenting Deoghar and Buxar as two distinct destinations.
- Availability search bar with date, guest, property, and room type controls.
- Room cards for Suite, Premium, and Deluxe rooms with capacity, area, bed, key amenities, price-from display, and room CTA.
- Dining, offers, facilities, experiences, gallery, testimonials, and location/contact sections based on the content file.
- A final booking CTA and complete footer with property-specific contact details.
- Make the content CMS-ready: avoid duplicating property-specific copy in components.
- Use loading, empty, error, validation, unavailable, payment-pending, and payment-failed states.

## API and Integration Requirements

Document and implement endpoints or typed actions for:

- Availability search.
- Temporary inventory hold.
- Hold validation and expiry.
- Reservation creation.
- Payment order creation.
- Payment result verification.
- Payment webhook handling.
- Reservation lookup by authenticated customer.
- Invoice generation/download.
- OTP request and verification.
- Manager reservation and inventory operations.
- WhatsApp notification dispatch and delivery webhook.

Protect public endpoints with validation, rate limits, bot protection where appropriate, and abuse monitoring. Validate webhook signatures before parsing business events.

## Security, Privacy, and Compliance

- Follow OWASP guidance for authentication, authorization, injection, CSRF, SSRF, file uploads, and webhook verification.
- Do not log OTPs, payment secrets, full tokens, or unnecessary personal data.
- Encrypt secrets with the deployment secret manager.
- Minimize stored personal data and define retention/deletion behavior.
- Add privacy policy, terms, cancellation policy, refund policy, and consent records.
- Do not store card numbers, CVV, or payment credentials.
- Use secure headers, CSP where compatible, HTTPS-only production cookies, and dependency scanning.

## SEO and Accessibility

- Use the supplied SEO titles and meta descriptions.
- Add canonical URLs, sitemap, robots rules, Open Graph images, and JSON-LD for `Hotel`, `LodgingBusiness`, `Room`, `BreadcrumbList`, and `FAQPage` where appropriate.
- Use clean slugs, server-rendered content, descriptive alt text, semantic headings, visible focus states, keyboard-operable dialogs, and accessible form errors.
- Validate mobile layout at 360px width and desktop layout at 1440px width.
- Optimize Core Web Vitals without sacrificing image quality.

## Delivery Sequence

Implement in this order:

1. Discover and document the previous website before making design or architecture decisions.
2. Establish the design system, shared layout, responsive navigation, SEO metadata, and content model.
3. Build the public home page and property/room/dining/facility/gallery pages from the supplied content and approved legacy references.
4. Build PostgreSQL schema, migrations, seed data, and availability calculation.
5. Build search, room selection, inventory holds, guest details, and server-side price calculation.
6. Add OTP authentication and customer account pages.
7. Add payment gateway order creation, verification, webhooks, reservation confirmation, and invoice generation.
8. Add WhatsApp/email adapters, templates, consent, delivery status, and manager handoff.
9. Build the manager console with property-scoped authorization and audit logging.
10. Add observability, error states, security controls.
11. Run production build and document environment variables, migrations, seed commands, webhook setup, deployment, rollback, and support procedures.

## Required Acceptance Tests

The implementation is complete only when these flows work:

- A visitor can open the home page and choose either Deoghar or Buxar.
- A visitor can search dates and guests and receive correct availability.
- Two concurrent booking attempts cannot sell the final room unit twice.
- An expired hold releases inventory.
- A customer can request and verify an OTP with expiry and attempt limits.
- A customer can pay using a mocked successful gateway response and receive a confirmed reservation only after server verification.
- A duplicate payment webhook does not duplicate the booking, invoice, or notification.
- A failed payment leaves inventory and reservation state recoverable according to policy.
- An authenticated customer can view a booking and download its invoice.
- A customer with WhatsApp consent receives the correct templated update; a customer without consent does not.
- A manager can see and update only authorized property reservations.
- Every manager change appears in the audit log.
- The public site works on mobile, has no horizontal overflow, and passes automated accessibility checks for primary flows.

## Previous Website Discovery and Browser Reference

The workspace may contain a previous hotel website or related folders with legacy HTML, CSS, PHP, JavaScript, image, font, document, and configuration files. Treat that previous site as an important reference for feature parity and brand continuity, but do not blindly copy its implementation.

For this project, the known legacy folder is `public_html/`. It contains PHP pages, shared includes, reusable components, CSS/plugins, JavaScript libraries, and approximately 168 image assets. Start discovery there and create a curated asset map before implementing the new UI. Copy only approved, relevant images into the modern app, preferably under a namespaced path such as `public/legacy/`; do not copy the entire legacy folder into the Next.js public directory.

### Local Code and Asset Discovery

Before implementation, recursively inspect the workspace and any supplied legacy-site folder for:

- `.html`, `.htm`, `.css`, `.scss`, `.js`, `.php`, `.inc`, `.json`, `.xml`, `.sql`, `.env.example`, and web-server configuration files.
- `images`, `img`, `assets`, `uploads`, `gallery`, `rooms`, `banner`, `logo`, `icons`, `fonts`, and `documents` folders.
- PHP entry points, includes, forms, booking redirects, contact actions, analytics snippets, third-party scripts, and hard-coded property data.
- Existing page routes, navigation labels, room types, amenities, offers, gallery categories, phone links, email links, WhatsApp links, maps, and booking-provider integrations.

Use `rg --files` or an equivalent file listing while excluding `node_modules`, `.next`, build output, caches, and secrets. Open and understand relevant files before replacing them. Identify which assets are owned by the hotel and may be reused. Do not copy credentials, customer records, database dumps, tracking identifiers, or unsafe legacy code into the new application.

### Running a Legacy PHP Site Locally

If the previous site is local and contains PHP:

1. Identify the document root and required PHP version/extensions.
2. Check for database, email, payment, upload, or external-service dependencies before starting it.
3. Use a safe local-only command such as `php -S 127.0.0.1:8080 -t <document-root>` only when PHP is available and the site can run without production credentials or production data.
4. Use mock or read-only configuration for external services. Never execute legacy payment, booking, email, upload, or database mutation actions against production.
5. If it cannot run safely, inspect the source and assets directly and record the blocker instead of inventing behavior.

### Browser Exploration Through MCP

Use the configured `hotel-browser` Playwright MCP server to browse the previous web portal when a valid URL is supplied or discovered in the repository. The browser agent should:

- Open the home page and every important property, room, dining, gallery, contact, booking, offer, and login route.
- Inspect visible text, headings, links, forms, responsive navigation, booking widgets, validation states, and outbound integrations.
- Check desktop and mobile layouts, capture screenshots of important states, and note image usage, spacing, typography, colors, and interaction patterns.
- Record the observed route map, user journeys, reusable content, missing states, and differences between the old portal and the supplied mockups.
- Prefer read-only exploration. Do not submit real bookings, payments, OTPs, contact forms, uploads, or account changes. Use test credentials and sandbox providers only when explicitly supplied.
- Never enter or expose passwords, payment details, OTPs, API keys, or private customer data in browser actions, screenshots, logs, prompts, or generated files.

If no previous-site URL is available, search repository documentation and environment examples for one. If it is still unavailable, ask the user for the URL and continue with local source and asset analysis. Never guess a URL.

### Required Legacy Reference Report

Before implementing the new experience, produce `docs/legacy-site-reference.md` containing:

- Local folders and relevant files discovered.
- Previous-site URL, runtime setup, and whether browser exploration succeeded.
- Route and feature inventory with screenshots or screenshot paths where available.
- Reusable image and asset inventory with dimensions, format, ownership/approval status, and proposed new path.
- Observed booking, contact, WhatsApp, payment, login, gallery, and manager workflows.
- Accessibility, security, performance, and responsive-layout issues found in the old site.
- A keep, improve, replace, or omit decision for each significant legacy feature.
- Explicit unknowns and questions for the hotel owner.

Use the report to preserve valuable brand and business behavior while improving responsiveness, accessibility, security, maintainability, and booking reliability.

### Homepage Parity Requirement

The first viewport of the modern homepage must follow the intent of Mockup1: it must clearly present two equally important, visibly clickable hotel modules for Deoghar and Buxar. Each module must use an approved hotel image, property name, location, short description, and a clear action, and must navigate to a distinct property page such as `/hotels/deoghar` and `/hotels/buxar`. Do not replace this destination choice with a tabs-only interaction or hide it below the fold.

Use a readable hospitality type scale. Body text should normally be at least 16px on desktop and mobile, navigation and metadata should remain legible, and primary headings should scale responsively without becoming cramped. Validate the first viewport at 360px, 768px, and 1440px widths.

## Working Style

Before changing code, first inspect the repository, previous website folders, legacy assets, and existing content. If a previous portal is available, browse it through the `hotel-browser` MCP server and create the legacy reference report before making major UI or architecture decisions. Preserve useful existing work and approved hotel images. State assumptions when the previous URL, provider credentials, image ownership, or business policies are unavailable. Use environment-variable placeholders and mocked adapters locally; never invent production credentials. Keep business logic testable outside React components. Prefer small, reversible changes and run focused tests after each feature slice.

Start by producing:

1. `docs/legacy-site-reference.md` based on local code/assets and read-only browser exploration where possible.
2. A concise architecture decision record that explains what is retained, improved, replaced, or omitted from the previous portal.
3. The route map and domain module map.
4. The database schema/migration plan.
5. The environment-variable contract.
6. A milestone task list with acceptance tests.

Then implement the site, booking platform along with payment gateway Integration end to end.
