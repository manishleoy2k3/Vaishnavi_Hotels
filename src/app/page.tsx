import Image from "next/image";
import Link from "next/link";
import {
  CarFront,
  CircleParking,
  Coffee,
  ConciergeBell,
  Waves,
  Wifi,
} from "lucide-react";
import { SiteHeader } from "@/app/components/site-header";
import { FooterSocialLinks } from "@/app/components/footer-social-links";
import { WhatsAppTestButton } from "@/app/components/whatsapp-test-button";
import { properties } from "@/app/lib/hotel-data";

const facilities = [
  { label: "Pick and Drop", Icon: CarFront },
  { label: "Parking Space", Icon: CircleParking },
  { label: "Room Service", Icon: ConciergeBell },
  { label: "Swimming Pool", Icon: Waves },
  { label: "Fibre Internet", Icon: Wifi },
  { label: "Breakfast", Icon: Coffee },
];

export default function Home() {
  return (
    <main>
      <SiteHeader />
      <section className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">THE VAISHNAVI HOTELS</p>
          <h1>
            Two destinations.
            <br />
            <em>One warm welcome.</em>
          </h1>
          <p>
            Discover comfortable stays, thoughtful service, and the quiet
            pleasure of feeling looked after in Deoghar and Buxar.
          </p>
        </div>
        <div
          className="hero-photo"
          aria-label="The Vaishnavi Hotels exterior"
          role="img"
        ></div>
      </section>
      <section className="destination-section page-section" id="properties">
        <div className="destination-heading">
          <p className="eyebrow gold">CHOOSE YOUR DESTINATION</p>
          <h2>
            Where will you
            <br />
            <em>stay with us?</em>
          </h2>
          <p>
            Two distinctive properties. One shared promise of comfort and warm
            Indian hospitality.
          </p>
        </div>
        <div className="destination-grid">
          {Object.values(properties).map((property) => (
            <Link
              className="destination-card"
              href={`/hotels/${property.slug}`}
              key={property.slug}
            >
              <div className="destination-image">
                <Image
                  src={property.cardImage}
                  alt={`${property.name} property`}
                  fill
                  sizes="(max-width: 800px) 100vw, 50vw"
                />
                <span className="card-number">
                  0{property.slug === "deoghar" ? 1 : 2}
                </span>
                <span className="card-arrow">↗</span>
              </div>
              <div className="destination-card-copy">
                <p className="eyebrow gold">{property.location}</p>
                <h3>{property.name}</h3>
                <p>{property.description}</p>
                <span className="card-link">
                  Explore property <span>→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="facilities-section page-section">
        <div>
          <p className="eyebrow gold">THE VAISHNAVI DIFFERENCE</p>
          <h2>
            Everything you need.
            <br />
            <em>Nothing you don&apos;t.</em>
          </h2>
        </div>
        <div className="facility-grid">
          {facilities.map(({ label, Icon }) => (
            <div className="facility-item" key={label}>
              <span className="facility-icon" aria-hidden="true">
                <Icon size={26} strokeWidth={1.8} />
              </span>
              <strong>{label}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className="dining-section page-section" id="dining">
        <div className="dining-photo">
          <Image
            src="/legacy/dining/restaurant.jpg"
            alt="Dining at The Vaishnavi Hotels"
            fill
            sizes="(max-width: 800px) 100vw, 50vw"
          />
        </div>
        <div className="dining-copy">
          <p className="eyebrow gold">A CULINARY DELIGHT</p>
          <h2>
            Make a meal
            <br />
            <em>of the moment.</em>
          </h2>
          <p>
            From a wholesome breakfast to satisfying lunches and memorable
            dinners, our culinary experience is designed to complement your
            stay.
          </p>
          <a className="text-link" href="#contact">
            Explore dining <span>↗</span>
          </a>
        </div>
      </section>
      <section className="home-cta">
        <p className="eyebrow">YOUR COMFORT. OUR COMMITMENT.</p>
        <h2>
          Stay in comfort.
          <br />
          <em>Leave with memories.</em>
        </h2>
        <Link className="gold-button" href="#properties">
          Choose your hotel <span>↗</span>
        </Link>
      </section>
      <footer id="contact">
        <div className="footer-brand">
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
          <FooterSocialLinks properties={[properties.deoghar]} />
          {process.env.NODE_ENV === "development" && <WhatsAppTestButton />}
        </div>
        {Object.values(properties).map((property) => (
          <div key={property.slug}>
            <p className="eyebrow">{property.slug.toUpperCase()}</p>
            <a href={`tel:${property.phone.replace(/\s/g, "")}`}>
              {property.phone}
            </a>
            <span>{property.address}</span>
          </div>
        ))}
        <div>
          <p className="eyebrow">EMAIL</p>
          <a href="mailto:reservations@thevaishnavihotels.com">
            reservations@thevaishnavihotels.com
          </a>
        </div>
        <div className="footer-bottom">
          <span>© 2026 The Vaishnavi Hotels</span>
          <span>Privacy · Terms · Cancellation policy</span>
          <span>Made for memorable stays.</span>
        </div>
      </footer>
    </main>
  );
}
