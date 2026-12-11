
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireSeller } from "@/lib/auth/seller";
import { createAdminClient } from "@/lib/supabase/admin";

const categories = [
  "Photo Frames",
  "Parents Gifts",
  "Couple Gifts",
  "Birthday Gifts",
  "Gift Hampers",
  "Mini Album",
  "Custom Gifts",
] as const;

const updateSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    category: z.enum(categories).optional(),
    sku: z.string().trim().max(100).nullable().optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    image: z.string().url().max(2048).optional(),
    images: z.array(z.string().url().max(2048)).max(10).optional(),
    seller_price: z.number().int().positive().max(10000000).optional(),
    stock: z.number().int().min(0).max(1000000).optional(),
    availability: z.enum(["available", "sold_out"]).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseId(value: string) {
  if (!/^[1-9]\d*$/.test(value)) return null;

  const id = Number(value);

  return Number.isSafeInteger(id) ? id : null;
}

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const auth = await requireSeller();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const { id: rawId } = await params;
    const id = parseId(rawId);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("seller_product_submissions")
      .select("*")
      .eq("id", id)
      .eq("seller_id", auth.seller.id)
      .maybeSingle();

    if (error) {
      console.error("Seller submission lookup error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to load product." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, message: "Product submission not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      product: data,
    });
  } catch (error) {
    console.error("Seller product GET error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const auth = await requireSeller();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const { id: rawId } = await params;
    const id = parseId(rawId);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            validation.error.issues[0]?.message ??
            "Invalid product details.",
        },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Verify ownership and ensure the admin has requested changes.
    const { data: existing, error: lookupError } = await admin
      .from("seller_product_submissions")
      .select("id, review_status")
      .eq("id", id)
      .eq("seller_id", auth.seller.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Seller submission lookup error:", lookupError);

      return NextResponse.json(
        { success: false, message: "Unable to verify product submission." },
        { status: 500 }
      );
    }

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Product submission not found." },
        { status: 404 }
      );
    }

    if (existing.review_status !== "changes_requested") {
      return NextResponse.json(
        {
          success: false,
          message:
            "This product cannot be edited right now. You can edit it after the admin requests changes.",
        },
        { status: 409 }
      );
    }

    const { data, error } = await admin
      .from("seller_product_submissions")
      .update({
        ...validation.data,
        review_status: "pending_review",
        review_feedback: null,
        submitted_at: new Date().toISOString(),
        reviewed_at: null,
        reviewed_by: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("seller_id", auth.seller.id)
      .eq("review_status", "changes_requested")
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Seller submission update error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to update product submission." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          message: "The submission changed. Refresh and try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product updated and resubmitted for admin review.",
      product: data,
    });
  } catch (error) {
    console.error("Seller product PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}
