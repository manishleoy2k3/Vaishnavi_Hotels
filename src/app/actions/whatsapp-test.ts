"use server";

import { normalizeWhatsAppRecipient } from "@/app/lib/whatsapp-phone";
import { getWhatsAppProvider, WhatsAppError } from "@/app/lib/whatsapp";

export type WhatsAppTestActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function sendWhatsAppTemplateTest(
  previousState: WhatsAppTestActionState,
  formData: FormData,
): Promise<WhatsAppTestActionState> {
  void previousState;
  void formData;

  if (process.env.NODE_ENV !== "development") {
    return {
      status: "error",
      message: "WhatsApp test sending is available only in local development.",
    };
  }

  const recipient = normalizeWhatsAppRecipient(
    process.env.WHATSAPP_TEST_RECIPIENT ?? "",
  );
  const templateName = process.env.WHATSAPP_MARKETING_TEMPLATE_NAME?.trim();
  const languageCode = process.env.WHATSAPP_MARKETING_TEMPLATE_LANGUAGE?.trim() || "en";
  if (!recipient || !templateName) {
    return {
      status: "error",
      message: "Set the test recipient and approved marketing template in .env.local.",
    };
  }

  try {
    await getWhatsAppProvider().sendTemplate(
      recipient,
      templateName,
      languageCode,
      [
        { type: "text", text: "Vaishnavi Test Guest" },
        { type: "text", text: "TEST-OFFER-001" },
        { type: "text", text: "Deoghar, Jharkhand" },
        { type: "text", text: "INR 2,500 (TEST ONLY)" },
      ],
      [
        { index: 0, value: "test-only-no-payment" },
        { index: 1, value: "Deoghar%2C%20Jharkhand" },
      ],
    );

    return {
      status: "success",
      message: "Meta accepted the test message. Check WhatsApp for delivery.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof WhatsAppError
        ? error.message
        : "The WhatsApp test message could not be sent.",
    };
  }
}