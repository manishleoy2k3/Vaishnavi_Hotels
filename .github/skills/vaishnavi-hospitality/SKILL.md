---
name: vaishnavi-hospitality
description: Use when building or changing hotel booking, room availability, reservations, payments, Razorpay webhooks, mobile OTP, invoices, WhatsApp notifications, SwiftBook, property-scoped manager access, or festival gallery uploads for The Vaishnavi Hotels.
---

# Vaishnavi Hospitality Skill

## Source Material

Use `Vaishnavi_Hotel_Website_contents.md` for approved copy and the two JPEG mockups for visual direction. Deoghar and Buxar are separate properties sharing a brand and domain model.

## Required Reasoning

- Inventory is date-based and must account for confirmed reservations, active holds, stop-sell dates, room quantity, and property scope.
- Reservation and payment commands must be idempotent and transactional.
- Payment redirects are not authoritative; verified gateway webhooks are authoritative.
- OTP values are secrets and must never be persisted or logged in plaintext.
- Invoices must derive from persisted reservation and payment data.
- WhatsApp messaging requires explicit opt-in and provider-template status tracking.
- Manager actions require property-scoped authorization and audit records.
- Festival uploads require authenticated manager access, MIME/size validation, safe object storage, metadata persistence, and moderation or publish state.

## Delivery Checklist

1. Identify the domain owner and nearest existing implementation.
2. Add or update typed contracts and validation.
3. Implement server-side business rules before UI wiring.
4. Add a focused test for the risky behavior.
5. Validate lint, build, and the relevant user flow.
