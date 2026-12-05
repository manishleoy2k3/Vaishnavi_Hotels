import { updateSession } from "@insforge/sdk/ssr/middleware";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  if (request.cookies.has("vaishnavi_phone_session")) return response;

  await updateSession({
    requestCookies: request.cookies,
    responseCookies: response.cookies,
    baseUrl: process.env.NEXT_PUBLIC_INSFORGE_URL,
    anonKey: process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY,
  });

  return response;
}

export const config = {
  matcher: ["/", "/hotels/:path*", "/account/:path*"],
};
