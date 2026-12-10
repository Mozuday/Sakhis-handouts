
import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function requireSeller() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      authorized: false as const,
      status: 401 as const,
      message: "Authentication required.",
    };
  }

  const { data: sellerRole, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "seller")
    .maybeSingle();

  if (roleError) {
    console.error("Seller role verification failed:", roleError);

    return {
      authorized: false as const,
      status: 500 as const,
      message: "Unable to verify seller permissions.",
    };
  }

  if (!sellerRole) {
    return {
      authorized: false as const,
      status: 403 as const,
      message: "Seller access required.",
    };
  }

  const admin = createAdminClient();

  const { data: seller, error: sellerError } = await admin
    .from("sellers")
    .select(
      "id, user_id, business_name, email, status, is_platform, must_change_password"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (sellerError) {
    console.error("Seller profile verification failed:", sellerError);

    return {
      authorized: false as const,
      status: 500 as const,
      message: "Unable to verify seller account.",
    };
  }

  if (!seller) {
    return {
      authorized: false as const,
      status: 403 as const,
      message: "Seller profile not found.",
    };
  }

  if (seller.must_change_password) {
    return {
      authorized: false as const,
      status: 403 as const,
      message: "Change your password before using seller features.",
    };
  }

  if (seller.status === "suspended") {
    return {
      authorized: false as const,
      status: 403 as const,
      message: "Your seller account is suspended.",
    };
  }

  if (seller.status !== "active") {
    return {
      authorized: false as const,
      status: 403 as const,
      message: "Your seller account is not active.",
    };
  }

  return {
    authorized: true as const,
    user,
    seller,
  };
}
