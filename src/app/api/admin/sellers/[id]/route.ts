
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const statusSchema = z
  .object({
    status: z.enum(["active", "suspended"]),
  })
  .strict();

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  // 1. Verify admin authorization.
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  // 2. Validate seller ID.
  const { id } = await context.params;
  const sellerId = Number(id);

  if (!Number.isSafeInteger(sellerId) || sellerId <= 0) {
    return NextResponse.json(
      { success: false, message: "Invalid seller ID." },
      { status: 400 }
    );
  }

  // 3. Validate request body.
  const body = await request.json().catch(() => null);
  const validation = statusSchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
      { success: false, message: "Invalid seller status." },
      { status: 400 }
    );
  }

  const { status: newStatus } = validation.data;

  try {
    const supabase = createAdminClient();

    // 4. Find the seller.
    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .select("id, user_id, business_name, status, is_platform, activated_at")
      .eq("id", sellerId)
      .maybeSingle();

    if (sellerError) {
      console.error("Seller status lookup failed:", sellerError);

      return NextResponse.json(
        { success: false, message: "Unable to load seller." },
        { status: 500 }
      );
    }

    if (!seller || seller.is_platform) {
      return NextResponse.json(
        { success: false, message: "Seller not found." },
        { status: 404 }
      );
    }

    // 5. Validate status transition.
    if (seller.status === newStatus) {
      return NextResponse.json(
        {
          success: false,
          message: `Seller is already ${newStatus}.`,
        },
        { status: 409 }
      );
    }

    const validTransition =
      (newStatus === "active" &&
        ["pending", "suspended"].includes(seller.status)) ||
      (newStatus === "suspended" &&
        seller.status === "active");

    if (!validTransition) {
      return NextResponse.json(
        {
          success: false,
          message: "This seller status transition is not allowed.",
        },
        { status: 409 }
      );
    }

    // 6. Ensure the seller has a linked Auth account and role.
    if (newStatus === "active") {
      if (!seller.user_id) {
        return NextResponse.json(
          {
            success: false,
            message:
              "This seller does not have a linked login account. Complete account setup first.",
          },
          { status: 409 }
        );
      }

      const { data: sellerRole, error: roleError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("user_id", seller.user_id)
        .eq("role", "seller")
        .maybeSingle();

      if (roleError) {
        console.error("Seller role lookup failed:", roleError);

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
            message:
              "Seller permissions are missing. Complete account setup first.",
          },
          { status: 409 }
        );
      }
    }

    // 7. Update status.
    const updateData =
      newStatus === "active"
        ? {
            status: "active" as const,
            activated_at:
              seller.activated_at ?? new Date().toISOString(),
          }
        : {
            status: "suspended" as const,
          };

    // Include previous status to prevent conflicting concurrent updates.
    const { data: updatedSeller, error: updateError } = await supabase
      .from("sellers")
      .update(updateData)
      .eq("id", sellerId)
      .eq("status", seller.status)
      .select("id, business_name, status, activated_at")
      .maybeSingle();

    if (updateError) {
      console.error("Seller status update failed:", updateError);

      return NextResponse.json(
        { success: false, message: "Unable to update seller status." },
        { status: 500 }
      );
    }

    if (!updatedSeller) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Seller status changed elsewhere. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        newStatus === "active"
          ? "Seller activated successfully."
          : "Seller suspended successfully.",
      seller: updatedSeller,
    });
  } catch (error) {
    console.error("Seller status update error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}
