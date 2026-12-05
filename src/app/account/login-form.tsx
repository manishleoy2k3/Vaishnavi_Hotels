"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { requestEmailOtp, verifyEmailOtp } from "@/app/account/actions";

type LoginMethod = "email" | "phone";

export function LoginForm() {
  const router = useRouter();
  const [method, setMethod] = useState<LoginMethod>("email");
  const [contact, setContact] = useState("");
  const [otp, setOtp] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function requestCode() {
    setMessage("");
    startTransition(async () => {
      if (method === "email") {
        const result = await requestEmailOtp(contact);
        setMessage(result.message);
        if (result.ok) setAwaitingCode(true);
        return;
      }

      try {
        const response = await fetch("/api/auth/phone/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: contact.trim() }),
        });
        const result = await response.json() as { ok?: boolean; message?: string; error?: string };
        setMessage(result.message ?? result.error ?? "We could not send a code.");
        if (response.ok) setAwaitingCode(true);
      } catch {
        setMessage("We could not reach the sign-in service. Please try again.");
      }
    });
  }

  function verifyCode() {
    setMessage("");
    startTransition(async () => {
      if (method === "email") {
        const result = await verifyEmailOtp(contact, otp);
        setMessage(result.message);
        if (result.ok) router.refresh();
        return;
      }

      try {
        const response = await fetch("/api/auth/phone/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: contact.trim(), otp: otp.trim() }),
        });
        const result = await response.json() as { ok?: boolean; message?: string; error?: string };
        setMessage(result.message ?? result.error ?? "We could not verify that code.");
        if (response.ok) router.refresh();
      } catch {
        setMessage("We could not reach the sign-in service. Please try again.");
      }
    });
  }

  function changeMethod(nextMethod: LoginMethod) {
    setMethod(nextMethod);
    setContact("");
    setOtp("");
    setAwaitingCode(false);
    setMessage("");
  }

  return (
    <section className="account-login" aria-labelledby="account-login-heading">
      <p className="eyebrow gold">GUEST ACCESS</p>
      <h2 id="account-login-heading">Your stay,<br /><em>at your pace.</em></h2>
      <p className="account-intro">Sign in with a one-time code to see bookings and invoices associated with your verified contact.</p>

      <div className="account-methods" role="group" aria-label="Choose sign-in method">
        <button
          type="button"
          className={method === "email" ? "account-method active" : "account-method"}
          aria-pressed={method === "email"}
          onClick={() => changeMethod("email")}
          disabled={isPending}
        >
          Email
        </button>
        <button
          type="button"
          className={method === "phone" ? "account-method active" : "account-method"}
          aria-pressed={method === "phone"}
          onClick={() => changeMethod("phone")}
          disabled={isPending}
        >
          Mobile
        </button>
      </div>

      <form
        className="account-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (awaitingCode) verifyCode();
          else requestCode();
        }}
      >
        <label htmlFor="account-contact">{method === "email" ? "Email address" : "Mobile number"}</label>
        <input
          id="account-contact"
          type={method === "email" ? "email" : "tel"}
          name={method === "email" ? "email" : "phone"}
          autoComplete={method === "email" ? "email" : "tel"}
          inputMode={method === "email" ? "email" : "tel"}
          placeholder={method === "email" ? "you@example.com" : "+91 98765 43210"}
          value={contact}
          onChange={(event) => setContact(event.target.value)}
          required
          disabled={isPending || awaitingCode}
        />
        {awaitingCode && (
          <>
            <label htmlFor="account-otp">Six-digit code</label>
            <input
              id="account-otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              disabled={isPending}
            />
          </>
        )}
        <button className="account-submit" type="submit" disabled={isPending}>
          {isPending ? "Please wait…" : awaitingCode ? "Verify and view bookings" : "Send one-time code"}
        </button>
        {awaitingCode && (
          <button
            className="account-resend"
            type="button"
            disabled={isPending}
            onClick={() => {
              setAwaitingCode(false);
              setOtp("");
              setMessage("");
            }}
          >
            Use a different {method === "email" ? "email address" : "mobile number"}
          </button>
        )}
        <p className="account-status" role="status" aria-live="polite">{message}</p>
      </form>
      {method === "phone" && <p className="account-note">Enter a ten-digit Indian mobile number or include the country code. Spaces and dashes are accepted.</p>}
    </section>
  );
}
