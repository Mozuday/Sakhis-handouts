
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = request.nextUrl;

  // Validate the configured production URL.
  const siteUrlValue = process.env.SITE_URL;

  if (!siteUrlValue) {
    return NextResponse.json(
      { message: "Site URL is not configured." },
      { status: 500 }
    );
  }

  let configuredOrigin: string;

  try {
    const siteUrl = new URL(siteUrlValue);

    if (
      siteUrl.pathname !== "/" ||
      siteUrl.search ||
      siteUrl.hash ||
      !["https:", "http:"].includes(siteUrl.protocol) ||
      (siteUrl.protocol === "http:" &&
        !["localhost", "127.0.0.1"].includes(siteUrl.hostname))
    ) {
      throw new Error("Invalid SITE_URL.");
    }

    configuredOrigin = siteUrl.origin;
  } catch {
    return NextResponse.json(
      { message: "Invalid SITE_URL configuration." },
      { status: 500 }
    );
  }

  // Preserve the current host so local sessions stay on localhost.
  const requestOrigin = requestUrl.origin;
  const isLocalhost =
    requestUrl.hostname === "localhost" ||
    requestUrl.hostname === "127.0.0.1";

  const allowedLocalOrigins = new Set([
  "http://localhost:8787",
  "http://127.0.0.1:8787",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

const allowedOrigin =
  requestOrigin === configuredOrigin ||
  allowedLocalOrigins.has(requestOrigin);

  const redirectOrigin = allowedOrigin
    ? requestOrigin
    : configuredOrigin;

  const loginUrl = new URL("/seller/login?error=invite", redirectOrigin);

  const errorCode = requestUrl.searchParams.get("error_code");
  const errorDescription = requestUrl.searchParams.get("error_description");

  if (errorCode || errorDescription) {
    console.error("Supabase authentication callback error:", {
      errorCode,
      errorDescription,
    });

    return NextResponse.redirect(loginUrl);
  }

  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");

  const next = requestUrl.searchParams.get("next");

  // Never allow arbitrary external redirect destinations.
  const allowedDestinations = [
  "/seller/set-password",
  "/seller/reset-password",
];

const destination = allowedDestinations.includes(next ?? "")
  ? next!
  : "/seller/set-password";

  const supabase = await createClient();

  let authError: { message: string } | null = null;

  if (code) {
    const { error } =
      await supabase.auth.exchangeCodeForSession(code);

    authError = error;
  } else if (
    tokenHash &&
    (type === "invite" || type === "recovery")
  ) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    authError = error;
  } else {
    authError = {
      message: "Invalid authentication callback parameters.",
    };
  }

  if (authError) {
    console.error(
      "Authentication callback failed:",
      authError.message
    );

    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(
    new URL(destination, redirectOrigin)
  );
}
