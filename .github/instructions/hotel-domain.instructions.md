---
name: hotel-domain
description: "Domain rules for the Vaishnavi Hotels booking platform, customer account, payments, notifications, and manager workflows."
applyTo: "src/**/*.{ts,tsx}"
---

## Domain Rules

- Model Deoghar and Buxar as data-backed properties, not separate hard-coded application branches.
- Availability is property, room type, date range, occupancy, inventory, reservation, and temporary-hold aware.
- Booking creation must recalculate rates, taxes, discounts, and totals on the server.
- Use human-readable booking references, immutable payment event IDs, invoice numbers, and reservation status history.
- OTP challenges must be hashed, expiring, attempt-limited, single-use, and rate-limited.
- Customer WhatsApp and marketing consent are separate fields. Do not send marketing messages without consent.
- Manager permissions must be scoped to assigned properties and sensitive actions must be audited.
- Use provider interfaces for SwiftBook, Razorpay, WhatsApp Business, SMS OTP, email, PDF invoices, and image storage.
- A UI placeholder is acceptable only when it visibly identifies the integration boundary and does not pretend that production behavior is complete.
