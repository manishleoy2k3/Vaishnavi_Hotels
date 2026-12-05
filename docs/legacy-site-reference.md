# Legacy Site Reference

## Sources Reviewed

- Local legacy site: `public_html/`
- Live reference: https://thevaishnavihotels.com/index.php
- Product content: `Vaishnavi_Hotel_Website_contents.md`
- Visual references: `Vaishnavi_Hotel_Mockup1.jpeg`, `Vaishnavi_Hotel_Mockup2.jpeg`

## Legacy Structure

The previous site is a PHP/HTML application with shared includes in `include/`, reusable page sections in `components/`, styles in `css/`, scripts in `js/`, and media in `images/` and `img/`. Important routes include `index.php`, `about.php`, `deoghar.php`, `buxar.php`, `rooms.php`, `facilities.php`, `amenities.php`, `offers.php`, and `contact.php`.

The legacy homepage includes a shared header, about section, booking form, an `Our Property` area with Deoghar and Buxar images, room sections, facilities, offers, amenities, video, and footer. The new site keeps those business sections while replacing PHP includes and legacy jQuery dependencies with typed Next.js components.

## Live Portal Observations

The live homepage uses the brand language `Experience Elegance and Comfort`, `Your Gateway to Timeless Luxury`, `Luxury Redefined`, and `Unparalleled Luxury Awaits You`. It presents Deoghar and Buxar, three room categories, facilities, restaurant/cafe/bar/bakery content, booking links, contact information, and SwiftBook links.

Observed room references:

- Suite Room: 400 sq. ft., king bed, sleeps 4-5, displayed from ₹9,000/night.
- Premium Room: 300 sq. ft., twin bed, sleeps 3-4, displayed from ₹5,000/night.
- Deluxe Room: 280 sq. ft., king bed, sleeps 2-3, displayed from ₹3,000/night.

Observed contacts:

- Deoghar: +91 88776 66600
- Buxar: +91 73209 22831
- Email: reservations@thevaishnavihotels.com

## Approved Reused Assets

A curated subset of the legacy media is copied into `public/legacy/`:

- `images/slide1.jpg` -> `public/legacy/hero-deoghar.jpg`
- `images/slide2.jpg` -> `public/legacy/hero-buxar.jpg`
- `images/res/deoghar.jpeg` -> `public/legacy/properties/deoghar.jpg`
- `images/res/buxar.jpeg` -> `public/legacy/properties/buxar.jpg`
- `images/room/*` and `images/buxar/*` -> `public/legacy/rooms/`
- `img/restaurant/1.jpg` -> `public/legacy/dining/restaurant.jpg`
- `images/vaishnavi_logo.jpg` -> `public/legacy/brand/logo.jpg`

The legacy folder contains approximately 168 image assets and is about 420 MB. The entire folder is intentionally not copied into the Next.js public directory; additional images should be promoted only when approved for a page or gallery.

## Keep / Improve / Replace

| Legacy feature | Decision | Modern implementation |
|---|---|---|
| Two-property homepage section | Improve | Large clickable destination modules linking to `/hotels/deoghar` and `/hotels/buxar`. |
| PHP includes and jQuery page assembly | Replace | Next.js App Router, typed shared components, and data-backed property configuration. |
| Hotel and room photography | Keep | Reused from `public_html` after curation. |
| SwiftBook booking links/widget | Improve | Deoghar embeds live SwiftBook date and guest search with loading and failure states; Buxar remains contact-only until its separate property ID is confirmed. |
| Room, facilities, dining, offers, and contact content | Keep and improve | Rebuilt as accessible HTML with larger typography and responsive layouts. |
| Legacy third-party scripts and hidden PHP endpoints | Replace | Typed provider adapters and server-side validation are required before production. |
| Festival/gallery uploads | Improve | Authenticated manager upload flow with validation, object storage, metadata, and publish state. |

## Remaining Unknowns

- Confirm the SwiftBook property ID for Buxar.
- Confirm room inventory counts, taxes, cancellation policies, and rate plans.
- Confirm image ownership and permission to reuse every legacy image in production.
- Confirm whether a safe sandbox exists for payment, OTP, WhatsApp, and booking tests.
- Provide any previous admin URL and test-only manager credentials if the manager portal must be replicated.
