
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

const submissionSchema = z.object({
  name: z.string().trim().min(2).max(150),
  category: z.enum(categories),
  sku: z.string().trim().max(100).optional().default(""),
  description: z.string().trim().min(10).max(5000),
  image: z.string().url().max(2048),
  images: z.array(z.string().url().max(2048)).max(10).default([]),
  seller_price: z.number().int().positive().max(10000000),
  stock: z.number().int().min(0).max(1000000),
  availability: z.enum(["available", "sold_out"]),
}).strict();

export async function GET() {
  try {
    const auth = await requireSeller();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const admin = createAdminClient();

    const [submissionsResult, liveProductsResult] = await Promise.all([
      admin
        .from("seller_product_submissions")
        .select("*")
        .eq("seller_id", auth.seller.id)
        .order("created_at", { ascending: false }),

      admin
        .from("products")
        .select(
          "id, name, slug, category, image, active, availability, created_at"
        )
        .eq("seller_id", auth.seller.id)
        .order("created_at", { ascending: false }),
    ]);

    if (submissionsResult.error) {
      console.error(
        "Seller submissions fetch error:",
        submissionsResult.error
      );

      return NextResponse.json(
        { success: false, message: "Unable to load your submissions." },
        { status: 500 }
      );
    }

    if (liveProductsResult.error) {
      console.error(
        "Seller live products fetch error:",
        liveProductsResult.error
      );

      return NextResponse.json(
        { success: false, message: "Unable to load your live products." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      products: submissionsResult.data ?? [],
      liveProducts: liveProductsResult.data ?? [],
    });
  } catch (error) {
    console.error("Seller products GET error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireSeller();

    if (!auth.authorized) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const body = await request.json().catch(() => null);
    const validation = submissionSchema.safeParse(body);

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

    const product = validation.data;
    const admin = createAdminClient();

    const { data, error } = await admin
      .from("seller_product_submissions")
      .insert({
        seller_id: auth.seller.id,
        product_id: null,
        name: product.name,
        category: product.category,
        sku: product.sku || null,
        description: product.description,
        image: product.image,
        images: product.images,
        seller_price: product.seller_price,
        stock: product.stock,
        availability: product.availability,
        review_status: "pending_review",
        submitted_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) {
      console.error("Seller product submission error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to submit your product." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product submitted successfully for admin review.",
        product: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Seller products POST error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong." },
      { status: 500 }
    );
  }
}
