import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function proxy(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase environment variables.");
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: claimsData,
    error: claimsError,
  } = await supabase.auth.getClaims();

  const pathname = request.nextUrl.pathname;

  const isAdminPage =
    pathname.startsWith("/admin") &&
    pathname !== "/admin/login";

  const isAdminApi =
    pathname.startsWith("/api/admin/") &&
    pathname !== "/api/admin/login" &&
    pathname !== "/api/admin/logout";

  const isSellerPage =
    pathname.startsWith("/seller") &&
    pathname !== "/seller/login" &&
    pathname !== "/seller/set-password" &&
    pathname !== "/seller/change-password";

  const isSellerApi =
    pathname.startsWith("/api/seller/") &&
    pathname !== "/api/seller/login" &&
    pathname !== "/api/seller/change-password";

  const isProtectedRoute =
    isAdminPage || isAdminApi || isSellerPage || isSellerApi;

  if (!isProtectedRoute) {
    return supabaseResponse;
  }

  const userId = claimsData?.claims?.sub;

  if (claimsError || typeof userId !== "string" || !userId) {
    if (isAdminApi || isSellerApi) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const loginPath = isSellerPage
      ? "/seller/login"
      : "/admin/login";

    return NextResponse.redirect(new URL(loginPath, request.url));
  }

  if (isAdminPage || isAdminApi) {
    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError || !adminRole) {
      if (isAdminApi) {
        return NextResponse.json(
          { success: false, message: "Administrator access required." },
          { status: roleError ? 500 : 403 }
        );
      }

      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  if (isSellerPage || isSellerApi) {
    const { data: sellerRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "seller")
      .maybeSingle();

    if (roleError || !sellerRole) {
      if (isSellerApi) {
        return NextResponse.json(
          { success: false, message: "Seller access required." },
          { status: roleError ? 500 : 403 }
        );
      }

      return NextResponse.redirect(
        new URL("/seller/login?error=access_denied", request.url)
      );
    }

    const admin = createAdminClient();

    const { data: seller, error: sellerError } = await admin
      .from("sellers")
      .select("id, status, must_change_password")
      .eq("user_id", userId)
      .maybeSingle();

    if (sellerError || !seller) {
      if (isSellerApi) {
        return NextResponse.json(
          {
            success: false,
            message: "Unable to verify seller account.",
          },
          { status: 500 }
        );
      }

      return NextResponse.redirect(
        new URL("/seller/login?error=account_inactive", request.url)
      );
    }

    if (seller.must_change_password) {
      if (isSellerApi) {
        return NextResponse.json(
          {
            success: false,
            message: "Change your password before using seller features.",
            code: "password_change_required",
          },
          { status: 403 }
        );
      }

      return NextResponse.redirect(
        new URL("/seller/change-password", request.url)
      );
    }

    if (seller.status !== "active") {
      if (isSellerApi) {
        return NextResponse.json(
          {
            success: false,
            message: "Your seller account is not active.",
          },
          { status: 403 }
        );
      }

      return NextResponse.redirect(
        new URL("/seller/login?error=account_inactive", request.url)
      );
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
