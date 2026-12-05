import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { LoginForm } from "@/app/account/login-form";
import { getCustomerSession } from "@/app/lib/customer-session";

type BookingRow = {
  id: string;
  booking_reference: string;
  property_slug: "deoghar" | "buxar";
  room_name: string;
  guest_name: string;
  check_in: string;
  check_out: string;
  adults: number;
  children: number;
  status: string;
  payment_status: string;
  total_amount_paise: number;
  currency: string;
};

type InvoiceRow = {
  id: string;
  booking_id: string;
  invoice_number: string;
  issued_at: string;
  subtotal_paise: number;
  tax_paise: number;
  total_paise: number;
  currency: string;
  pdf_storage_key: string | null;
};

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${value}T12:00:00+05:30`));
}

function displayMoney(value: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

export default async function AccountPage() {
  const session = await getCustomerSession();
  let bookings: BookingRow[] = [];
  let invoices: InvoiceRow[] = [];
  let loadFailed = false;

  if (session) {
    const { data, error } = await session.client.database
      .from("hotel_bookings")
      .select("id, booking_reference, property_slug, room_name, guest_name, check_in, check_out, adults, children, status, payment_status, total_amount_paise, currency")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      loadFailed = true;
    } else {
      bookings = (data ?? []) as BookingRow[];
      if (bookings.length > 0) {
        const { data: invoiceData, error: invoiceError } = await session.client.database
          .from("hotel_invoices")
          .select("id, booking_id, invoice_number, issued_at, subtotal_paise, tax_paise, total_paise, currency, pdf_storage_key")
          .in("booking_id", bookings.map((booking) => booking.id))
          .order("issued_at", { ascending: false })
          .limit(100);

        if (invoiceError) {
          loadFailed = true;
        } else {
          invoices = (invoiceData ?? []) as InvoiceRow[];
        }
      }
    }
  }

  return (
    <main className="account-page">
      <SiteHeader />
      <section className="account-shell">
        {!session ? (
          <LoginForm />
        ) : (
          <div className="account-bookings">
            <div className="account-heading-row">
              <div>
                <p className="eyebrow gold">GUEST ACCOUNT</p>
                <h1>Your bookings <em>and invoices.</em></h1>
                <p className="account-intro">Signed in as {session.label}</p>
              </div>
            </div>

            {loadFailed ? (
              <p className="account-empty" role="alert">We could not load your reservations right now. Please refresh the page or try again shortly.</p>
            ) : bookings.length === 0 ? (
              <div className="account-empty">
                <h2>No bookings to show yet.</h2>
                <p>Your reservations will appear here when a booking is associated with this verified email address or mobile number.</p>
                <a className="invoice-download" href="/api/account/sample-invoice">Download sample invoice PDF</a>
                <Link href="/#booking">Plan a stay <span aria-hidden="true">↗</span></Link>
              </div>
            ) : (
              <div className="booking-list">
                {bookings.map((booking) => {
                  const bookingInvoices = invoices.filter((invoice) => invoice.booking_id === booking.id);
                  const property = booking.property_slug === "deoghar" ? "The Vaishnavi Deoghar" : "The Vaishnavi Buxar";
                  return (
                    <article className="booking-card" key={booking.id}>
                      <div className="booking-card-heading">
                        <div>
                          <p className="eyebrow gold">{property}</p>
                          <h2>{booking.room_name}</h2>
                        </div>
                        <span className="booking-status">{booking.status.replaceAll("_", " ")}</span>
                      </div>
                      <p className="booking-reference">Booking reference <strong>{booking.booking_reference}</strong></p>
                      <dl className="booking-facts">
                        <div><dt>Guest</dt><dd>{booking.guest_name}</dd></div>
                        <div><dt>Check-in</dt><dd>{displayDate(booking.check_in)}</dd></div>
                        <div><dt>Check-out</dt><dd>{displayDate(booking.check_out)}</dd></div>
                        <div><dt>Guests</dt><dd>{booking.adults} adults{booking.children ? `, ${booking.children} children` : ""}</dd></div>
                        <div><dt>Payment</dt><dd>{booking.payment_status.replaceAll("_", " ")}</dd></div>
                        <div><dt>Total</dt><dd>{displayMoney(booking.total_amount_paise, booking.currency)}</dd></div>
                      </dl>
                      <section className="invoice-list" aria-label={`Invoices for booking ${booking.booking_reference}`}>
                        <h3>Invoices</h3>
                        {bookingInvoices.map((invoice) => (
                          <div className="invoice-row" key={invoice.id}>
                            <span>{invoice.invoice_number}</span>
                            <span>{displayMoney(invoice.total_paise, invoice.currency)}</span>
                            <span>{displayDate(invoice.issued_at.slice(0, 10))}</span>
                            {invoice.pdf_storage_key && <span className="invoice-file">Document on file</span>}
                          </div>
                        ))}
                        <div className="invoice-row sample-invoice-row">
                          <div>
                            <strong>Sample invoice</strong>
                            <span>Demo only - not a tax invoice</span>
                          </div>
                          <a
                            className="invoice-download"
                            href={`/api/account/sample-invoice?bookingId=${encodeURIComponent(booking.id)}`}
                          >
                            Download sample PDF
                          </a>
                        </div>
                      </section>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
