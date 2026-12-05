import { redirect } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { NotificationPreferencesForm } from "@/app/account/settings-form";
import type { NotificationPreferences } from "@/app/account/actions";
import {
  getCustomerSession,
  getCustomerVerifiedPhone,
} from "@/app/lib/customer-session";

function readPreferences(value: unknown): NotificationPreferences {
  const profile =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  return {
    email: profile.email === true,
    sms: profile.sms === true,
    whatsapp: profile.whatsapp === true,
    whatsappMarketing: profile.whatsappMarketing === true,
  };
}

export default async function PreferencesPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/account");
  const phone = await getCustomerVerifiedPhone(session);

  return (
    <main className="account-page">
      <SiteHeader />
      <section className="account-shell">
        <div className="account-settings-heading">
          <p className="eyebrow gold">GUEST ACCOUNT</p>
          <h1>
            Your <em>preferences.</em>
          </h1>
          <p className="account-intro">
            Choose service updates and promotional messages separately.
          </p>
        </div>
        {session.userId ? (
          <NotificationPreferencesForm
            preferences={readPreferences(
              session.profile.notification_preferences,
            )}
            hasVerifiedPhone={phone !== null}
          />
        ) : (
          <p className="account-empty" role="status">
            Notification preferences are available after signing in with your
            email. Sign out and sign in again to continue.
          </p>
        )}
      </section>
    </main>
  );
}
