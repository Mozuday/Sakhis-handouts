
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSlug } from "@/lib/slug";

const productSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    price: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    discount_price: z
      .number()
      .int()
      .min(0)
      .max(Number.MAX_SAFE_INTEGER),
    category: z.enum([
      "Photo Frames",
      "Parents Gifts",
      "Couple Gifts",
      "Birthday Gifts",
      "Gift Hampers",
      "Mini Album",
      "Custom Gifts",
    ]),
    image: z.url().refine((value) => value.startsWith("https://"), {
      message: "Image must use HTTPS.",
    }),
    description: z.string().trim().min(5).max(5000),
  })
  .strict()
  .refine(
    (product) =>
      product.discount_price === 0 ||
      product.discount_price < product.price,
    {
      message: "Discounted price must be lower than the original price.",
      path: ["discount_price"],
    }
  );

export async function GET() {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error("Admin product listing error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to load products." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      products: data ?? [],
    });
  } catch (error) {
    console.error("Admin product listing error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load products." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const body: unknown = await request.json();
    const validation = productSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product details.",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const product = validation.data;
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("products")
      .insert({
        name: product.name,
        slug: createSlug(product.name),
        price: product.price,
        discount_price: product.discount_price,
        category: product.category,
        image: product.image,
        description: product.description,
        active: true,
        starred: false,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Admin product creation error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to create product." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully.",
        product: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin product creation error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to create product." },
      { status: 500 }
    );
  }
}
