import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Payment service is not configured." },
        { status: 500 }
      );
    }

    const body = await req.json();

    const productSlug =
      typeof body.productSlug === "string"
        ? body.productSlug.trim()
        : "";

    const quantity = Number(body.quantity);

    if (
      !productSlug ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      return NextResponse.json(
        { error: "Invalid product or quantity." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const { data: product, error: productError } = await supabase
      .from("products")
      .select(
        "id, name, slug, price, discount_price, availability, active"
      )
      .eq("slug", productSlug)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    if (
      product.active === false ||
      product.availability === "sold_out"
    ) {
      return NextResponse.json(
        { error: "This product is currently unavailable." },
        { status: 409 }
      );
    }

    const unitPrice = Number(
      product.discount_price ?? product.price
    );

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return NextResponse.json(
        { error: "Invalid product price." },
        { status: 400 }
      );
    }

    const amountPaise =
      Math.round(unitPrice * 100) * quantity;

    if (
      !Number.isSafeInteger(amountPaise) ||
      amountPaise <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid payment amount." },
        { status: 400 }
      );
    }

    const storeOrderId = `SH-${randomUUID()}`;

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: storeOrderId,
      notes: {
        store_order_id: storeOrderId,
        product_slug: product.slug,
        quantity: String(quantity),
      },
    });

    return NextResponse.json({
      id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      store_order_id: storeOrderId,
      product: {
        name: product.name,
        slug: product.slug,
      },
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);

    return NextResponse.json(
      { error: "Unable to create payment order." },
      { status: 500 }
    );
  }
}