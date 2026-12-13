
import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

const ALLOWED_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

type OrderStatus = (typeof ALLOWED_STATUSES)[number];

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const searchParams = request.nextUrl.searchParams;

    const requestedPage = Number(searchParams.get("page") ?? "1");
    const page =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    const pageSize = 50;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const supabase = createAdminClient();

    const { data: orders, error, count } = await supabase
      .from("orders")
      .select(
        `
          id,
          order_number,
          customer_name,
          customer_email,
          customer_phone,
          delivery_city,
          delivery_state,
          subtotal_paise,
          total_paise,
          payment_status,
          order_status,
          created_at,
          shipped_at,
          delivered_at,
          cancelled_at
        `,
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("Admin orders listing error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to load orders." },
        { status: 500 }
      );
    }

    const orderIds = (orders ?? []).map((order) => order.id);

    let items: Array<{
      id: number;
      order_id: number;
      product_id: number | null;
      product_name: string;
      product_slug: string | null;
      quantity: number;
      unit_price_paise: number;
      line_total_paise: number;
    }> = [];

    if (orderIds.length > 0) {
      const { data: orderItems, error: itemsError } = await supabase
        .from("order_items")
        .select(
          `
            id,
            order_id,
            product_id,
            product_name,
            product_slug,
            quantity,
            unit_price_paise,
            line_total_paise
          `
        )
        .in("order_id", orderIds)
        .order("id", { ascending: true });

      if (itemsError) {
        console.error("Admin order items listing error:", itemsError);

        return NextResponse.json(
          { success: false, message: "Unable to load order items." },
          { status: 500 }
        );
      }

      items = orderItems ?? [];
    }

    const itemsByOrder = new Map<number, typeof items>();

    for (const item of items) {
      const existing = itemsByOrder.get(item.order_id) ?? [];
      existing.push(item);
      itemsByOrder.set(item.order_id, existing);
    }

    const result = (orders ?? []).map((order) => ({
      ...order,
      items: itemsByOrder.get(order.id) ?? [],
    }));

    return NextResponse.json({
      success: true,
      orders: result,
      pagination: {
        page,
        pageSize,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / pageSize),
      },
    });
  } catch (error) {
    console.error("Admin orders listing error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load orders." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();

  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, message: auth.message },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();

    const orderId = Number(body.orderId);
    const status = body.status;

    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0 ||
      typeof status !== "string" ||
      !ALLOWED_STATUSES.includes(status as OrderStatus)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid order or status." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const now = new Date().toISOString();

    const updateData: {
      order_status: OrderStatus;
      updated_at: string;
      shipped_at?: string;
      delivered_at?: string;
      cancelled_at?: string;
    } = {
      order_status: status as OrderStatus,
      updated_at: now,
    };

    if (status === "shipped") {
      updateData.shipped_at = now;
    }

    if (status === "delivered") {
      updateData.delivered_at = now;
    }

    if (status === "cancelled") {
      updateData.cancelled_at = now;
    }

    const { data: updatedOrder, error } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", orderId)
      .select(
        `
          id,
          order_number,
          order_status,
          shipped_at,
          delivered_at,
          cancelled_at,
          updated_at
        `
      )
      .maybeSingle();

    if (error) {
      console.error("Admin order status update failed:", error);

      return NextResponse.json(
        { success: false, message: "Unable to update order status." },
        { status: 500 }
      );
    }

    if (!updatedOrder) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Order status updated successfully.",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Admin order status update error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update order status." },
      { status: 500 }
    );
  }
}
