---
name: implement-booking-platform
description: Build or extend the Vaishnavi Hotels booking platform with safe availability, reservations, payments, OTP accounts, invoices, WhatsApp notifications, and manager workflows.
agent: vaishnavi-hotel-builder
---

Implement the requested booking-platform slice for The Vaishnavi Hotels.

Before editing:
1. Read `Vaishnavi_Hotels_Master_Build_Prompt.md` and `Vaishnavi_Hotel_Website_contents.md`.
2. Inspect the existing route, domain, and persistence structure.
3. State the controlling domain rule, the smallest implementation slice, and one focused validation command.

Implementation requirements:
- Keep booking totals and availability server-authoritative.
- Use transactions, idempotency keys, and provider webhook verification for booking and payment operations.
- Keep provider credentials in environment variables and provide mock adapters for local development.
- Add focused tests for availability, expired holds, duplicate webhooks, payment failures, authorization, and consent.
- Keep customer and manager experiences responsive and accessible.

Finish by reporting changed files, integrations still requiring credentials, and validation results.
