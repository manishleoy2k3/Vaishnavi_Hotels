import { redirect } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { ProfileSettingsForm } from "@/app/account/settings-form";
import { getCustomerSession, getCustomerVerifiedPhone } from "@/app/lib/customer-session";

export default async function ProfilePage() {
  const session = await getCustomerSession();
  if (!session) redirect("/account");
  const phone = await getCustomerVerifiedPhone(session);

  return (
    <main className="account-page">
      <SiteHeader />
      <section className="account-shell">
        <div className="account-settings-heading">
          <p className="eyebrow gold">GUEST ACCOUNT</p>
          <h1>Your <em>profile.</em></h1>
          <p className="account-intro">Keep the details associated with your hotel account up to date.</p>
        </div>
        {session.userId ? (
          <ProfileSettingsForm
            name={session.name ?? ""}
            email={session.email ?? ""}
            phone={phone ?? ""}
          />
        ) : (
          <p className="account-empty" role="status">
            Profile settings are available after signing in with your email. Sign out and sign in again to continue.
          </p>
        )}
      </section>
    </main>
  );
}
