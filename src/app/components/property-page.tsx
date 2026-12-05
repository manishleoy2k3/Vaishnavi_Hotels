import Image from "next/image";
import Link from "next/link";
import { AvailabilityForm } from "@/app/components/availability-form";
import { FooterSocialLinks } from "@/app/components/footer-social-links";
import { SiteHeader } from "@/app/components/site-header";
import type { HotelProperty } from "@/app/lib/hotel-data";

const highlights = [
  "Complimentary Wi-Fi",
  "Multi-cuisine dining",
  "Swimming pool",
  "24/7 room service",
  "Secure parking",
  "Warm, attentive hospitality",
];

export function PropertyPage({ property }: { property: HotelProperty }) {
  return (
    <main className="hotel-page">
      <SiteHeader propertyPage />

      <section
        className="hotel-hero"
        style={{ backgroundImage: `url("${property.heroImage}")` }}
      >
        <div className="hotel-hero__shade" />
        <div className="hotel-hero__content">
          <p className="hotel-eyebrow">
            THE VAISHNAVI HOTELS · {property.location}
          </p>
          <h1>{property.name}</h1>
          <p className="hotel-hero__description">{property.description}</p>
          <div className="hotel-hero__actions">
            <a className="gold-button" href="#booking">
              Check availability <span aria-hidden="true">→</span>
            </a>
            <a className="hotel-hero__secondary" href="#rooms">
              Explore rooms <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="hotel-hero__location">
            <span aria-hidden="true">⌖</span>
            {property.address}
          </div>
        </div>
        <div className="hotel-hero__caption">
          A warm welcome, a restful stay
        </div>
      </section>

      <section className="hotel-booking" id="booking">
        <div className="hotel-container hotel-booking__layout">
          <div className="hotel-booking__intro">
            <p className="eyebrow gold">BOOK DIRECT</p>
            <h2>
              Make room
              <br />
              for a <em>good stay.</em>
            </h2>
            <p>
              Choose your dates and guest details to see live room availability.
            </p>
          </div>
          <AvailabilityForm
            initialProperty={property.slug}
            showDestination={false}
          />
        </div>
      </section>

      <section className="hotel-intro hotel-container">
        <div className="hotel-intro__title">
          <p className="eyebrow gold">A STAY THAT FEELS RIGHT</p>
          <h2>
            Comfort in the heart
            <br />
            of <em>{property.location.split(",")[0]}.</em>
          </h2>
        </div>
        <div className="hotel-intro__copy">
          <p>
            Welcome to {property.name}, where modern comfort meets warm
            hospitality. Settle into thoughtfully designed rooms, enjoy the
            conveniences that make travel easier, and let our team take care of
            the details.
          </p>
          <a
            className="hotel-text-link"
            href={`tel:${property.phone.replaceAll(" ", "")}`}
          >
            Talk to our team <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section className="hotel-rooms" id="rooms">
        <div className="hotel-container">
          <div className="hotel-section-heading">
            <div>
              <p className="eyebrow gold">ROOMS & SUITES</p>
              <h2>
                Find your kind
                <br />
                of <em>comfort.</em>
              </h2>
            </div>
            <p>
              Thoughtful spaces to unwind, recharge, and feel at home during
              your stay.
            </p>
          </div>

          <div className="hotel-room-grid">
            {property.roomImages.map((room, index) => (
              <article className="hotel-room-card" key={room.name}>
                <Link
                  className="hotel-room-card__image"
                  href="#booking"
                  aria-label={`Check availability for ${room.name}`}
                >
                  <Image
                    src={room.image}
                    alt={`${room.name} at ${property.name}`}
                    fill
                    sizes="(max-width: 760px) 100vw, (max-width: 1080px) 50vw, 33vw"
                  />
                  <span className="hotel-room-card__number">0{index + 1}</span>
                  <span className="hotel-room-card__view">Explore room ↗</span>
                </Link>
                <div className="hotel-room-card__body">
                  <div className="hotel-room-card__title">
                    <h3>{room.name}</h3>
                    <p>{room.details}</p>
                  </div>
                  <div className="hotel-room-card__rate">
                    <span>From</span>
                    <strong>
                      {room.price}
                      <small> / night</small>
                    </strong>
                  </div>
                  <Link className="hotel-room-card__book" href="#booking">
                    Check dates <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="hotel-rate-note">
            Displayed room rates are indicative. Confirm live rates and
            availability in the booking engine.
          </p>
        </div>
      </section>

      <section className="hotel-experience" id="experience">
        <div className="hotel-experience__image">
          <Image
            src="/legacy/dining/restaurant.jpg"
            alt="Dining at The Vaishnavi Hotels"
            fill
            sizes="(max-width: 760px) 100vw, 50vw"
          />
        </div>
        <div className="hotel-experience__copy">
          <p className="eyebrow gold">THOUGHTFUL HOSPITALITY</p>
          <h2>
            The details
            <br />
            make the <em>difference.</em>
          </h2>
          <p>
            From an easy arrival to a comfortable night&apos;s rest, enjoy
            considerate service and useful amenities throughout your stay.
          </p>
          <div className="hotel-amenities">
            {highlights.map((highlight, index) => (
              <div className="hotel-amenity" key={highlight}>
                <span>0{index + 1}</span>
                {highlight}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="hotel-contact">
        <p className="eyebrow">YOUR STAY STARTS HERE</p>
        <h2>
          We look forward
          <br />
          to welcoming you.
        </h2>
        <a className="gold-button" href="#booking">
          Check your dates <span aria-hidden="true">↗</span>
        </a>
        <a
          className="hotel-contact__phone"
          href={`tel:${property.phone.replaceAll(" ", "")}`}
        >
          Or call {property.phone}
        </a>
      </section>

      <footer className="hotel-footer" id="contact">
        <div className="hotel-footer__brand">
          <Link
            className="footer-logo-link"
            href="/"
            aria-label="The Vaishnavi Hotels home"
          >
            <Image
              className="footer-logo"
              src="/legacy/brand/logo.jpg"
              alt="The Vaishnavi Hotels & Resorts"
              width={220}
              height={110}
            />
          </Link>
          <FooterSocialLinks properties={[property]} />
        </div>
        <div>
          <p className="eyebrow">CONTACT</p>
          <a href={`tel:${property.phone.replaceAll(" ", "")}`}>
            {property.phone}
          </a>
          <a href="mailto:reservations@thevaishnavihotels.com">
            reservations@thevaishnavihotels.com
          </a>
        </div>
        <div>
          <p className="eyebrow">FIND US</p>
          <span>{property.address}</span>
        </div>
        <div className="hotel-footer__bottom">
          <span>© 2026 The Vaishnavi Hotels</span>
          <Link href="/">Explore both hotels ↗</Link>
          <Link href="/account">My bookings ↗</Link>
        </div>
      </footer>
    </main>
  );
}
