import "server-only";

import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();

  // Verify the user against Supabase Auth.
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

  // Check the user's administrator role.
  const { data: adminRole, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (roleError || !adminRole) {
    return {
      authorized: false as const,
      status: 403 as const,
      message: "Administrator access required.",
    };
  }

  return {
    authorized: true as const,
    user,
  };
}