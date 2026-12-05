import { authorizeWhatsAppTestRequest } from "@/app/lib/whatsapp-test-auth";
import { getWhatsAppProvider, WhatsAppError } from "@/app/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 4096;
const MAX_MESSAGE_LENGTH = 1000;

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
      { error: "WhatsApp test sending is not configured on the server." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!authorized) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const message = body && typeof body === "object" && "message" in body
    ? (body as { message?: unknown }).message
    : null;
  if (
    typeof message !== "string"
    || message.trim().length === 0
    || message.trim().length > MAX_MESSAGE_LENGTH
  ) {
    return Response.json(
      { error: `Message must contain 1 to ${MAX_MESSAGE_LENGTH} characters.` },
      { status: 400 },
    );
  }

  try {
    const result = await getWhatsAppProvider().sendText(message.trim());
    return Response.json(
      { ok: true, status: "accepted_by_meta", messageId: result.messageId },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof WhatsAppError) {
      const status = error.kind === "configuration" ? 503 : 502;
      return Response.json(
        { error: error.message },
        { status, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(
      { error: "The WhatsApp message could not be sent." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}