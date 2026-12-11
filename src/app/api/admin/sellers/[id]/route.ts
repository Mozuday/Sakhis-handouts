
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

async function authorizeAdmin() {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return {
      response: NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      ),
      supabase: null,
    };
  }

  return {
    response: null,
    supabase: createAdminClient(),
  };
}

async function getSellerId(context: RouteContext) {
  const { id } = await context.params;
  const sellerId = Number(id);

  if (!Number.isSafeInteger(sellerId) || sellerId <= 0) {
    return null;
  }

  return sellerId;
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  const auth = await authorizeAdmin();

  if (auth.response) return auth.response;

  const sellerId = await getSellerId(context);

  if (!sellerId) {
    return NextResponse.json(
      { success: false, message: "Invalid seller ID." },
      { status: 400 }
    );
  }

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
    const supabase = auth.supabase!;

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
      (newStatus === "suspended" && seller.status === "active");

    if (!validTransition) {
      return NextResponse.json(
        {
          success: false,
          message: "This seller status transition is not allowed.",
        },
        { status: 409 }
      );
    }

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

export async function DELETE(
  _request: NextRequest,
  context: RouteContext
) {
  const auth = await authorizeAdmin();

  if (auth.response) return auth.response;

  const sellerId = await getSellerId(context);

  if (!sellerId) {
    return NextResponse.json(
      { success: false, message: "Invalid seller ID." },
      { status: 400 }
    );
  }

  try {
    const supabase = auth.supabase!;

    // 1. Load the seller and verify that deletion is allowed.
    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .select("id, business_name, status, user_id, is_platform")
      .eq("id", sellerId)
      .maybeSingle();

    if (sellerError) {
      console.error("Seller deletion lookup failed:", sellerError);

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

    // Only unused pending seller profiles can be permanently deleted.
    if (seller.status !== "pending") {
      return NextResponse.json(
        {
          success: false,
          message:
            "Only pending sellers can be permanently deleted. Suspend active sellers instead.",
        },
        { status: 409 }
      );
    }

    // Never delete an account that is linked to Supabase Auth.
    if (seller.user_id) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This seller has a linked login account. Deletion is blocked.",
        },
        { status: 409 }
      );
    }

    // 2. Check existing products.
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id")
      .eq("seller_id", sellerId);

    if (productsError) {
      console.error("Seller product check failed:", productsError);

      return NextResponse.json(
        { success: false, message: "Unable to verify seller products." },
        { status: 500 }
      );
    }

    const productIds = (products ?? []).map((product) => product.id);

    // 3. Check seller product submissions.
    const { count: submissionCount, error: submissionsError } =
      await supabase
        .from("seller_product_submissions")
        .select("id", { count: "exact", head: true })
        .eq("seller_id", sellerId);

    if (submissionsError) {
      console.error(
        "Seller submission check failed:",
        submissionsError
      );

      return NextResponse.json(
        {
          success: false,
          message: "Unable to verify seller submissions.",
        },
        { status: 500 }
      );
    }

    // 4. Check order history through the seller's products.
    let orderItemCount = 0;

    if (productIds.length > 0) {
      const { count, error: ordersError } = await supabase
        .from("order_items")
        .select("id", { count: "exact", head: true })
        .in("product_id", productIds);

      if (ordersError) {
        console.error("Seller order check failed:", ordersError);

        return NextResponse.json(
          {
            success: false,
            message: "Unable to verify seller order history.",
          },
          { status: 500 }
        );
      }

      orderItemCount = count ?? 0;
    }

    // 5. Block deletion if any business records exist.
    if (
      productIds.length > 0 ||
      (submissionCount ?? 0) > 0 ||
      orderItemCount > 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "This seller has associated business records and cannot be deleted. Suspend the seller instead.",
          details: {
            product_count: productIds.length,
            submission_count: submissionCount ?? 0,
            order_item_count: orderItemCount,
          },
        },
        { status: 409 }
      );
    }

    // 6. Delete only if the seller is still pending and unlinked.
    const { data: deletedSeller, error: deleteError } = await supabase
      .from("sellers")
      .delete()
      .eq("id", sellerId)
      .eq("status", "pending")
      .eq("is_platform", false)
      .is("user_id", null)
      .select("id, business_name")
      .maybeSingle();

    if (deleteError) {
      console.error("Seller deletion failed:", deleteError);

      return NextResponse.json(
        {
          success: false,
          message:
            "Unable to delete seller. A database relationship may still reference this seller.",
        },
        { status: 409 }
      );
    }

    if (!deletedSeller) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Seller changed or was deleted elsewhere. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Seller deleted successfully.",
      seller: deletedSeller,
    });
  } catch (error) {
    console.error("Seller deletion error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}
