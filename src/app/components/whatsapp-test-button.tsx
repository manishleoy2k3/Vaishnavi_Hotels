"use client";

import { useActionState } from "react";
import { MessageCircle } from "lucide-react";
import {
  sendWhatsAppTemplateTest,
  type WhatsAppTestActionState,
} from "@/app/actions/whatsapp-test";

const initialState: WhatsAppTestActionState = {
  status: "idle",
  message: "Sends one test template to WHATSAPP_TEST_RECIPIENT.",
};

export function WhatsAppTestButton() {
  const [state, formAction, isPending] = useActionState(
    sendWhatsAppTemplateTest,
    initialState,
  );

  return (
    <form className="whatsapp-test" action={formAction}>
      <button
        className="whatsapp-test__button"
        type="submit"
        disabled={isPending}
      >
        <MessageCircle size={17} aria-hidden="true" />
        {isPending ? "Sending…" : "Send test WhatsApp now"}
      </button>
      <p
        className={`whatsapp-test__status whatsapp-test__status--${state.status}`}
        role="status"
        aria-live="polite"
      >
        {state.message}
      </p>
    </form>
  );
}
