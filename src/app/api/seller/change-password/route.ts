
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const passwordSchema = z
  .object({
    password: z.string().min(12).max(128),
    confirm_password: z.string().min(12).max(128),
  })
  .strict()
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export async function POST(request: NextRequest) {
  try {
    // 1. Validate the request.
    const body = await request.json().catch(() => null);
    const validation = passwordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            validation.error.issues[0]?.message ?? "Invalid password.",
        },
        { status: 400 }
      );
    }

    const { password } = validation.data;

    // 2. Verify the authenticated user.
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    // 3. Verify seller role.
    const { data: sellerRole, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "seller")
      .maybeSingle();

    if (roleError) {
      console.error("Seller role verification failed:", roleError);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to verify seller permissions.",
        },
        { status: 500 }
      );
    }

    if (!sellerRole) {
      return NextResponse.json(
        {
          success: false,
          message: "Seller access required.",
        },
        { status: 403 }
      );
    }

    // 4. Load the seller profile using the server-only admin client.
    const admin = createAdminClient();

    const { data: seller, error: sellerError } = await admin
      .from("sellers")
      .select("id, status, must_change_password")
      .eq("user_id", user.id)
      .maybeSingle();

    if (sellerError) {
      console.error("Seller profile lookup failed:", sellerError);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to verify seller account.",
        },
        { status: 500 }
      );
    }

    if (!seller) {
      return NextResponse.json(
        {
          success: false,
          message: "Seller profile not found.",
        },
        { status: 403 }
      );
    }

    if (seller.status === "suspended") {
      return NextResponse.json(
        {
          success: false,
          message: "Your seller account is suspended. Contact the administrator.",
        },
        { status: 403 }
      );
    }

    if (!seller.must_change_password) {
      return NextResponse.json(
        {
          success: false,
          message: "Your initial password has already been changed.",
        },
        { status: 409 }
      );
    }

    // 5. Update the password using the authenticated user's session.
    const { error: passwordError } = await supabase.auth.updateUser({
      password,
    });

    if (passwordError) {
      console.error("Seller password update failed:", passwordError);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to update your password. Please try again.",
        },
        { status: 400 }
      );
    }

    // 6. Clear the mandatory password-change flag.
    const { error: updateError } = await admin
      .from("sellers")
      .update({
        must_change_password: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", seller.id);

    if (updateError) {
      console.error(
        "Seller password-change flag update failed:",
        updateError
      );

      return NextResponse.json(
        {
          success: false,
          message:
            "Your password was updated, but account setup could not be completed. Submit the same new password again to finish setup.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your password has been changed successfully.",
      seller_status: seller.status,
    });
  } catch (error) {
    console.error("Seller password-change endpoint error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to process your password change.",
      },
      { status: 500 }
    );
  }
}
