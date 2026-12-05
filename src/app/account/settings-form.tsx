"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  updateCustomerName,
  updateNotificationPreferences,
  verifyAndSaveCustomerPhone,
  type NotificationPreferences,
} from "@/app/account/actions";

type ProfileSettingsFormProps = {
  name: string;
  email: string;
  phone: string;
};

export function ProfileSettingsForm({
  name,
  email,
  phone,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [nameValue, setNameValue] = useState(name);
  const [phoneValue, setPhoneValue] = useState(phone);
  const [otp, setOtp] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [nameMessage, setNameMessage] = useState("");
  const [phoneMessage, setPhoneMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameMessage("");
    startTransition(async () => {
      const result = await updateCustomerName(nameValue);
      setNameMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  function requestPhoneCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPhoneMessage("");
    startTransition(async () => {
      try {
        const response = await fetch("/api/auth/phone/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phoneValue.trim() }),
        });
        const result = (await response.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        setPhoneMessage(
          result.message ?? result.error ?? "We could not send a code.",
        );
        if (response.ok) {
          setAwaitingCode(true);
          setOtp("");
        }
      } catch {
        setPhoneMessage(
          "We could not reach the verification service. Please try again.",
        );
      }
    });
  }

  function verifyPhoneCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPhoneMessage("");
    startTransition(async () => {
      const result = await verifyAndSaveCustomerPhone(phoneValue, otp);
      setPhoneMessage(result.message);
      if (result.ok) {
        setAwaitingCode(false);
        setOtp("");
        router.refresh();
      }
    });
  }

  return (
    <div className="account-settings">
      <section
        className="account-settings-card"
        aria-labelledby="profile-name-heading"
      >
        <h2 id="profile-name-heading">Your name</h2>
        <form className="account-form" onSubmit={saveName}>
          <label htmlFor="profile-name">Full name</label>
          <input
            id="profile-name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={80}
            value={nameValue}
            onChange={(event) => setNameValue(event.target.value)}
            required
            disabled={isPending}
          />
          <button className="account-submit" type="submit" disabled={isPending}>
            {isPending ? "Please wait…" : "Save name"}
          </button>
          <p className="account-status" role="status" aria-live="polite">
            {nameMessage}
          </p>
        </form>
      </section>

      <section
        className="account-settings-card"
        aria-labelledby="profile-email-heading"
      >
        <h2 id="profile-email-heading">Sign-in email</h2>
        <label htmlFor="profile-email">Verified email address</label>
        <input id="profile-email" type="email" value={email} readOnly />
      </section>

      <section
        className="account-settings-card"
        aria-labelledby="profile-phone-heading"
      >
        <h2 id="profile-phone-heading">Mobile number</h2>
        <p className="account-note">
          A one-time SMS code is required before a new mobile number is saved.
        </p>
        <form
          className="account-form"
          onSubmit={awaitingCode ? verifyPhoneCode : requestPhoneCode}
        >
          <label htmlFor="profile-phone">
            Mobile number, including country code
          </label>
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            value={phoneValue}
            onChange={(event) => {
              setPhoneValue(event.target.value);
              setPhoneMessage("");
            }}
            required
            disabled={isPending || awaitingCode}
          />
          {awaitingCode && (
            <>
              <label htmlFor="profile-phone-otp">Six-digit SMS code</label>
              <input
                id="profile-phone-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
                disabled={isPending}
              />
            </>
          )}
          <button className="account-submit" type="submit" disabled={isPending}>
            {isPending
              ? "Please wait…"
              : awaitingCode
                ? "Verify and save mobile"
                : "Send SMS code"}
          </button>
          {awaitingCode && (
            <button
              className="account-resend"
              type="button"
              disabled={isPending}
              onClick={() => {
                setAwaitingCode(false);
                setOtp("");
                setPhoneMessage("");
              }}
            >
              Use a different number
            </button>
          )}
          <p className="account-status" role="status" aria-live="polite">
            {phoneMessage}
          </p>
        </form>
      </section>
    </div>
  );
}

type NotificationPreferencesFormProps = {
  preferences: NotificationPreferences;
  hasVerifiedPhone: boolean;
};

const preferenceChannels: Array<{
  key: keyof NotificationPreferences;
  title: string;
  description: string;
}> = [
  {
    key: "email",
    title: "Email",
    description: "Booking updates sent to your verified email.",
  },
  {
    key: "sms",
    title: "SMS",
    description: "Booking updates sent by text to your verified mobile.",
  },
  {
    key: "whatsapp",
    title: "WhatsApp booking updates",
    description: "Service messages about your reservations.",
  },
  {
    key: "whatsappMarketing",
    title: "WhatsApp offers and promotions",
    description: "Optional marketing messages. You can opt out at any time.",
  },
];

export function NotificationPreferencesForm({
  preferences,
  hasVerifiedPhone,
}: NotificationPreferencesFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(preferences);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    startTransition(async () => {
      const result = await updateNotificationPreferences(values);
      setMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  return (
    <form
      className="account-settings-card account-preferences-form"
      onSubmit={savePreferences}
    >
      <fieldset className="account-preference-list" disabled={isPending}>
        <legend className="visually-hidden">
          Booking and marketing notification preferences
        </legend>
        {preferenceChannels.map(({ key, title, description }) => (
          <label className="account-preference" key={key}>
            <span>
              <strong>{title}</strong>
              <small>{description}</small>
              {key !== "email" && !hasVerifiedPhone && (
                <small>
                  Verify a mobile number in Profile to enable this channel.
                </small>
              )}
            </span>
            <input
              type="checkbox"
              name={key}
              checked={values[key]}
              disabled={key !== "email" && !hasVerifiedPhone}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  [key]: event.target.checked,
                }))
              }
              aria-label={`${title} opt-in`}
            />
          </label>
        ))}
      </fieldset>
      <button className="account-submit" type="submit" disabled={isPending}>
        {isPending ? "Please wait…" : "Save preferences"}
      </button>
      <p className="account-status" role="status" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
