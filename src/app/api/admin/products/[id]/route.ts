
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const updateSchema = z
  .object({
    active: z.boolean().optional(),
    starred: z.boolean().optional(),
    availability: z.enum(["available", "sold_out"]).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.active !== undefined ||
      value.starred !== undefined ||
      value.availability !== undefined,
    { message: "At least one update field is required." }
  );

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body: unknown = await request.json();
    const validation = updateSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product update.",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const updates = validation.data;
    const supabase = createAdminClient();

    // Enforce the four-featured-product limit on the server.
    if (updates.starred === true) {
      const { data: currentProduct, error: currentError } =
        await supabase
          .from("products")
          .select("id, starred")
          .eq("id", id)
          .maybeSingle();

      if (currentError) {
        console.error(currentError);

        return NextResponse.json(
          { success: false, message: "Unable to verify product." },
          { status: 500 }
        );
      }

      if (!currentProduct) {
        return NextResponse.json(
          { success: false, message: "Product not found." },
          { status: 404 }
        );
      }

      if (!currentProduct.starred) {
        const { count, error: countError } = await supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("starred", true);

        if (countError) {
          console.error(countError);

          return NextResponse.json(
            {
              success: false,
              message: "Unable to check featured products.",
            },
            { status: 500 }
          );
        }

        if ((count ?? 0) >= 4) {
          return NextResponse.json(
            {
              success: false,
              message: "Only four featured products are allowed.",
            },
            { status: 409 }
          );
        }
      }
    }

    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Admin product update error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to update product." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product updated successfully.",
      product: data,
    });
  } catch (error) {
    console.error("Admin product update error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update product." },
      { status: 500 }
    );
  }
}
