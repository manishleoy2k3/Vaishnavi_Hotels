import "server-only";
import { normalizeWhatsAppRecipient } from "@/app/lib/whatsapp-phone";
import {
  buildWhatsAppTemplateComponents,
  type WhatsAppUrlButtonParameter,
} from "@/app/lib/whatsapp-template";

export class WhatsAppError extends Error {
  constructor(
    message: string,
    readonly kind: "configuration" | "unavailable" | "rejected",
  ) {
    super(message);
  }
}

export type WhatsAppSendResult = {
  messageId: string;
};

export type WhatsAppTemplateParameter = {
  type: "text";
  text: string;
};

export interface WhatsAppProvider {
  sendText(message: string): Promise<WhatsAppSendResult>;
  sendTemplate(
    recipient: string,
    templateName: string,
    languageCode: string,
    parameters: WhatsAppTemplateParameter[],
    urlButtonParameters?: WhatsAppUrlButtonParameter[],
  ): Promise<WhatsAppSendResult>;
}

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new WhatsAppError(
      `Missing required environment variable: ${name}`,
      "configuration",
    );
  }
  return value;
}

class MetaWhatsAppCloudProvider implements WhatsAppProvider {
  private async sendPayload(payload: Record<string, unknown>): Promise<WhatsAppSendResult> {
    const accessToken = requiredEnv("WHATSAPP_ACCESS_TOKEN");
    const phoneNumberId = requiredEnv("WHATSAPP_PHONE_NUMBER_ID");
    const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION?.trim() || "v25.0";

    if (!/^\d+$/.test(phoneNumberId)) {
      throw new WhatsAppError(
        "WHATSAPP_PHONE_NUMBER_ID must contain digits only.",
        "configuration",
      );
    }
    if (!/^v\d+\.\d+$/.test(apiVersion)) {
      throw new WhatsAppError(
        "WHATSAPP_GRAPH_API_VERSION must use the format vNN.N.",
        "configuration",
      );
    }

    let response: Response;
    try {
      response = await fetch(
        `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10_000),
          cache: "no-store",
        },
      );
    } catch {
      throw new WhatsAppError(
        "The WhatsApp Cloud API is unavailable. Please try again later.",
        "unavailable",
      );
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new WhatsAppError(
        "The WhatsApp Cloud API returned an invalid response.",
        "unavailable",
      );
    }

    if (!response.ok) {
      throw new WhatsAppError(
        `WhatsApp rejected the message (HTTP ${response.status}). Check the credentials, recipient eligibility, and 24-hour service window.`,
        "rejected",
      );
    }

    const messages = result && typeof result === "object" && "messages" in result
      ? (result as { messages?: unknown }).messages
      : null;
    const firstMessage = Array.isArray(messages) ? messages[0] : null;
    const messageId = firstMessage && typeof firstMessage === "object" && "id" in firstMessage
      ? (firstMessage as { id?: unknown }).id
      : null;

    if (typeof messageId !== "string" || !messageId) {
      throw new WhatsAppError(
        "WhatsApp accepted the request without returning a message ID.",
        "unavailable",
      );
    }

    return { messageId };
  }

  async sendText(message: string): Promise<WhatsAppSendResult> {
    const recipient = normalizeWhatsAppRecipient(
      requiredEnv("WHATSAPP_TEST_RECIPIENT"),
    );
    if (!recipient) {
      throw new WhatsAppError(
        "WHATSAPP_TEST_RECIPIENT must be a valid E.164 phone number.",
        "configuration",
      );
    }

    return this.sendPayload({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "text",
      text: { preview_url: false, body: message },
    });
  }

  async sendTemplate(
    rawRecipient: string,
    templateName: string,
    languageCode: string,
    parameters: WhatsAppTemplateParameter[],
    urlButtonParameters: WhatsAppUrlButtonParameter[] = [],
  ): Promise<WhatsAppSendResult> {
    const recipient = normalizeWhatsAppRecipient(rawRecipient);
    if (!recipient) {
      throw new WhatsAppError("The booking contains an invalid WhatsApp number.", "rejected");
    }
    if (!/^[a-z0-9_]{1,512}$/.test(templateName)) {
      throw new WhatsAppError("WHATSAPP_BOOKING_TEMPLATE_NAME is invalid.", "configuration");
    }
    if (!/^[a-z]{2,3}(?:_[A-Z]{2})?$/.test(languageCode)) {
      throw new WhatsAppError("WHATSAPP_BOOKING_TEMPLATE_LANGUAGE is invalid.", "configuration");
    }
    return this.sendPayload({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "template",
      template: {
        name: templateName,
        language: { code: languageCode },
        components: buildWhatsAppTemplateComponents(
          parameters.map(({ text }) => text),
          urlButtonParameters,
        ),
      },
    });
  }
}

export function getWhatsAppProvider(): WhatsAppProvider {
  return new MetaWhatsAppCloudProvider();
}