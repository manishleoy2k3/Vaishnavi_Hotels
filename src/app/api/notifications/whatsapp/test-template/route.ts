import { authorizeWhatsAppTestRequest } from "@/app/lib/whatsapp-test-auth";
import { normalizeWhatsAppRecipient } from "@/app/lib/whatsapp-phone";
import { getWhatsAppProvider, WhatsAppError } from "@/app/lib/whatsapp";
import type { WhatsAppUrlButtonParameter } from "@/app/lib/whatsapp-template";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 8192;

type TestTemplateRequest = {
  kind: "booking" | "marketing";
  bodyParameters: string[];
  urlButtonParameters?: WhatsAppUrlButtonParameter[];
};

function isTestTemplateRequest(value: unknown): value is TestTemplateRequest {
  if (!value || typeof value !== "object") return false;
  const body = value as Record<string, unknown>;
  if (body.kind !== "booking" && body.kind !== "marketing") return false;
  if (
    !Array.isArray(body.bodyParameters)
    || body.bodyParameters.length < 1
    || body.bodyParameters.length > 100
    || body.bodyParameters.some((parameter) =>
      typeof parameter !== "string" || parameter.length > 1024
    )
  ) {
    return false;
  }

  if (body.urlButtonParameters === undefined) return true;
  if (!Array.isArray(body.urlButtonParameters) || body.urlButtonParameters.length > 2) {
    return false;
  }
  const usedIndices = new Set<number>();
  return body.urlButtonParameters.every((button) => {
    if (!button || typeof button !== "object") return false;
    const parameter = button as Record<string, unknown>;
    const validIndex = parameter.index === 0 || parameter.index === 1;
    const uniqueIndex = validIndex && !usedIndices.has(parameter.index as number);
    if (uniqueIndex) usedIndices.add(parameter.index as number);
    return uniqueIndex
      && typeof parameter.value === "string"
      && parameter.value.length > 0
      && parameter.value.length <= 2000
      && !/[\u0000-\u001f\u007f]/.test(parameter.value);
  });
}

export async function POST(request: Request) {
  if (
    process.env.NODE_ENV === "production"
    && process.env.WHATSAPP_TEST_ENABLED !== "true"
  ) {
    return Response.json({ error: "WhatsApp test sending is disabled." }, { status: 404 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  const authorized = authorizeWhatsAppTestRequest(request);
  if (authorized === null) {
    return Response.json(
      { error: "WhatsApp test sending is not configured on this server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!authorized) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!isTestTemplateRequest(body)) {
    return Response.json(
      { error: "Provide a valid template kind, body parameters, and URL-button parameters." },
      { status: 400 },
    );
  }

  const templateName = process.env[
    body.kind === "booking"
      ? "WHATSAPP_BOOKING_TEMPLATE_NAME"
      : "WHATSAPP_MARKETING_TEMPLATE_NAME"
  ]?.trim();
  const languageCode = process.env[
    body.kind === "booking"
      ? "WHATSAPP_BOOKING_TEMPLATE_LANGUAGE"
      : "WHATSAPP_MARKETING_TEMPLATE_LANGUAGE"
  ]?.trim() || "en";
  const recipient = normalizeWhatsAppRecipient(process.env.WHATSAPP_TEST_RECIPIENT ?? "");
  if (!templateName || !recipient) {
    return Response.json(
      { error: "Configure the selected approved template and test recipient on the server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const result = await getWhatsAppProvider().sendTemplate(
      recipient,
      templateName,
      languageCode,
      body.bodyParameters.map((text) => ({ type: "text", text })),
      body.urlButtonParameters ?? [],
    );
    return Response.json(
      { ok: true, status: "accepted_by_meta", messageId: result.messageId },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof WhatsAppError) {
      return Response.json(
        { error: "WhatsApp rejected or could not send the template." },
        { status: error.kind === "configuration" ? 503 : 502 },
      );
    }
    return Response.json(
      { error: "The WhatsApp template could not be sent." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}