import Link from "next/link";
import Image from "next/image";
import { signOutCustomer } from "@/app/account/actions";
import { getCustomerSession } from "@/app/lib/customer-session";

function getInitials(name: string | null, email: string | null): string {
  const source = name || email?.split("@")[0]?.replace(/[._-]+/g, " ") || "";
  const initials = source
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase())
    .join("");
  return initials || "G";
}

export async function SiteHeader({ propertyPage = false }: { propertyPage?: boolean }) {
  const customer = await getCustomerSession();
  const initials = customer ? getInitials(customer.name, customer.email) : "";

  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="The Vaishnavi Hotels home">
        <Image className="brand-logo" src="/legacy/brand/logo.jpg" alt="The Vaishnavi Hotels & Resorts" width={188} height={94} priority />
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        <Link href="/">Home</Link>
        <Link href="/#properties">Our hotels</Link>
        <details className="site-nav-dropdown">
          <summary>Rooms</summary>
          <div className="site-nav-dropdown__menu">
            <Link href="/hotels/deoghar#rooms">The Vaishnavi Deoghar</Link>
            <Link href="/hotels/buxar#rooms">The Vaishnavi Buxar</Link>
          </div>
        </details>
        <Link href={propertyPage ? "#experience" : "/#dining"}>{propertyPage ? "Experience" : "Dining"}</Link>
        <Link href={propertyPage ? "#contact" : "/#contact"}>Contact</Link>
        {customer ? (
          <details className="site-nav-dropdown site-account-dropdown">
            <summary aria-label={`${customer.name ?? customer.label} account menu`}>{initials}</summary>
            <div className="site-nav-dropdown__menu site-account-menu">
              <Link href="/account/profile">Profile</Link>
              <Link href="/account/preferences">Preferences</Link>
              <Link href="/account">My bookings</Link>
              <form action={signOutCustomer}>
                <button type="submit">Log out</button>
              </form>
            </div>
          </details>
        ) : (
          <Link href="/account">My bookings</Link>
        )}
      </nav>
      <details className="site-mobile-nav">
        <summary>Menu</summary>
        <nav aria-label="Mobile navigation">
          <Link href="/">Home</Link>
          <Link href="/#properties">Our hotels</Link>
          <details className="site-mobile-nav__rooms">
            <summary>Rooms</summary>
            <Link href="/hotels/deoghar#rooms">The Vaishnavi Deoghar</Link>
            <Link href="/hotels/buxar#rooms">The Vaishnavi Buxar</Link>
          </details>
          <Link href={propertyPage ? "#experience" : "/#dining"}>{propertyPage ? "Experience" : "Dining"}</Link>
          <Link href={propertyPage ? "#contact" : "/#contact"}>Contact</Link>
          {customer ? (
            <details className="site-mobile-nav__account">
              <summary>{initials} · Account</summary>
              <Link href="/account/profile">Profile</Link>
              <Link href="/account/preferences">Preferences</Link>
              <Link href="/account">My bookings</Link>
              <form action={signOutCustomer}>
                <button type="submit">Log out</button>
              </form>
            </details>
          ) : (
            <Link href="/account">My bookings</Link>
          )}
        </nav>
      </details>
    </header>
  );
}
