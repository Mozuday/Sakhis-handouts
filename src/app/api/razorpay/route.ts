
import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import crypto from "crypto";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type CustomerDetails = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  message?: string;
};

type EmailData = {
  orderId: number;
  orderNumber: string;
  customer: CustomerDetails;
  productName: string;
  quantity: number;
  amountPaise: number;
};

function isValidCustomer(customer: CustomerDetails) {
  return (
    typeof customer?.name === "string" &&
    customer.name.trim().length >= 2 &&
    typeof customer.email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) &&
    typeof customer.phone === "string" &&
    customer.phone.replace(/\D/g, "").length >= 10 &&
    typeof customer.address === "string" &&
    customer.address.trim().length >= 5 &&
    typeof customer.city === "string" &&
    customer.city.trim().length > 0 &&
    typeof customer.state === "string" &&
    customer.state.trim().length > 0 &&
    typeof customer.pincode === "string" &&
    /^\d{6}$/.test(customer.pincode)
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

async function sendOrderConfirmationEmail(
  supabase: ReturnType<typeof createAdminClient>,
  data: EmailData
) {
  // Claim the email before sending it.
  // This prevents simultaneous Razorpay callbacks from sending duplicates.
  const { data: claimedOrder, error: claimError } = await supabase
    .from("orders")
    .update({
      confirmation_email_status: "sending",
      confirmation_email_last_attempt_at: new Date().toISOString(),
      confirmation_email_error: null,
    })
    .eq("id", data.orderId)
    .in("confirmation_email_status", ["pending", "failed"])
    .select("id")
    .maybeSingle();

  if (claimError) {
    console.error("Email claim failed:", claimError);
    return;
  }

  // Already sent or another request is currently sending it.
  if (!claimedOrder) {
    return;
  }

  try {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      throw new Error("RESEND_API_KEY is missing.");
    }

    const resend = new Resend(apiKey);

    const from =
      process.env.RESEND_FROM_EMAIL ||
      "Sakhi's Handouts <no-reply@auth.sakhis-handouts.in>";

    const name = escapeHtml(data.customer.name);
    const orderNumber = escapeHtml(data.orderNumber);
    const productName = escapeHtml(data.productName);
    const address = escapeHtml(data.customer.address);
    const city = escapeHtml(data.customer.city);
    const state = escapeHtml(data.customer.state);
    const pincode = escapeHtml(data.customer.pincode);
    const phone = escapeHtml(data.customer.phone);
    const message = escapeHtml(data.customer.message || "No message");

    const amount = (data.amountPaise / 100).toFixed(2);

    const { error: emailError } = await resend.emails.send({
      from,
      to: [data.customer.email.trim().toLowerCase()],
      subject: `Order confirmed! Your order #${data.orderNumber}`,
      html: `
        <!DOCTYPE html>
        <html>
          <body style="margin:0;padding:24px;background:#faf8f5;font-family:Arial,sans-serif;color:#333;">
            <div style="max-width:600px;margin:auto;background:#fff;padding:32px;border-radius:12px;">
              <h1 style="color:#6d5143;">Thank you, ${name}!</h1>

              <p>Your payment was successfully verified and your order has been confirmed.</p>

              <div style="background:#faf7f2;padding:20px;border-radius:8px;">
                <h2 style="margin-top:0;">Order details</h2>
                <p><strong>Order ID:</strong> ${orderNumber}</p>
                <p><strong>Product:</strong> ${productName}</p>
                <p><strong>Quantity:</strong> ${data.quantity}</p>
                <p><strong>Total paid:</strong> ₹${amount}</p>
                <p><strong>Payment status:</strong> Paid</p>
              </div>

              <h3>Delivery address</h3>
              <p>
                ${address}<br/>
                ${city}, ${state}<br/>
                ${pincode}
              </p>

              <p><strong>Phone:</strong> ${phone}</p>
              <p><strong>Your message:</strong> ${message}</p>

              <hr style="border:none;border-top:1px solid #eee;margin:24px 0;" />

              <p>We appreciate your order.</p>
              <p><strong>Sakhi's Handouts</strong></p>
            </div>
          </body>
        </html>
      `,
    });

    if (emailError) {
      throw new Error(emailError.message);
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        confirmation_email_status: "sent",
        confirmation_email_sent_at: new Date().toISOString(),
        confirmation_email_error: null,
      })
      .eq("id", data.orderId);

    if (updateError) {
      console.error(
        "Email sent, but email status update failed:",
        updateError
      );
    } else {
      console.log("Order confirmation email sent:", data.orderNumber);
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown email error";

    console.error("Order confirmation email failed:", errorMessage);

    await supabase
      .from("orders")
      .update({
        confirmation_email_status: "failed",
        confirmation_email_error: errorMessage.slice(0, 1000),
      })
      .eq("id", data.orderId);
  }
}

async function sendTelegramNotification(data: {
  orderNumber: string;
  razorpayOrderId: string;
  customer: CustomerDetails;
  productName: string;
  quantity: number;
  amountPaise: number;
  photos: string[];
}) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.error("Telegram environment variables are missing.");
    return;
  }

  const message = `
🛒 NEW ORDER RECEIVED

Order ID:
${data.orderNumber}

Razorpay Order ID:
${data.razorpayOrderId}

Product:
${data.productName}

Quantity:
${data.quantity}

Amount:
₹${(data.amountPaise / 100).toFixed(2)}

Delivery:
FREE

👤 CUSTOMER DETAILS

Name:
${data.customer.name}

Email:
${data.customer.email}

Phone:
${data.customer.phone}

📍 ADDRESS

${data.customer.address}
${data.customer.city}, ${data.customer.state}
${data.customer.pincode}

💬 CUSTOM MESSAGE

${data.customer.message || "No message"}

✅ PAYMENT STATUS:
VERIFIED AND PAID
`;

  const messageResponse = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
      }),
    }
  );

  if (!messageResponse.ok) {
    console.error(
      "Telegram message failed:",
      await messageResponse.text()
    );
  }

  for (const photo of data.photos) {
    const photoResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendPhoto`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          photo,
        }),
      }
    );

    if (!photoResponse.ok) {
      console.error(
        "Telegram photo failed:",
        await photoResponse.text()
      );
    }
  }
}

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

    const {
      storeOrderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      productSlug,
      quantity,
      customer,
      photos,
    } = body;

    if (
      typeof storeOrderId !== "string" ||
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      typeof productSlug !== "string" ||
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) < 1 ||
      Number(quantity) > 10 ||
      !isValidCustomer(customer)
    ) {
      return NextResponse.json(
        { error: "Invalid payment verification data." },
        { status: 400 }
      );
    }

    const uploadedPhotos: string[] = Array.isArray(photos)
      ? photos.filter(
          (photo: unknown): photo is string =>
            typeof photo === "string" &&
            photo.startsWith("https://res.cloudinary.com/")
        )
      : [];

    if (
      uploadedPhotos.length !==
      (Array.isArray(photos) ? photos.length : 0)
    ) {
      return NextResponse.json(
        { error: "Invalid uploaded photo URL." },
        { status: 400 }
      );
    }

    // Verify Razorpay signature.
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest();

    const receivedSignature = Buffer.from(
      razorpay_signature,
      "hex"
    );

    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(
        expectedSignature,
        receivedSignature
      )
    ) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const [razorpayOrder, payment] = await Promise.all([
      razorpay.orders.fetch(razorpay_order_id),
      razorpay.payments.fetch(razorpay_payment_id),
    ]);

    if (
      razorpayOrder.receipt !== storeOrderId ||
      payment.order_id !== razorpay_order_id ||
      payment.status !== "captured" ||
      payment.currency !== "INR" ||
      payment.amount !== razorpayOrder.amount ||
      razorpayOrder.currency !== "INR"
    ) {
      return NextResponse.json(
        { error: "Payment could not be confirmed." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // Fetch product and recalculate the expected amount.
    const { data: product, error: productError } = await supabase
      .from("products")
      .select(
        "id, name, slug, price, discount_price, availability, active"
      )
      .eq("slug", productSlug)
      .single();

    if (
      productError ||
      !product ||
      product.active === false ||
      product.availability === "sold_out"
    ) {
      return NextResponse.json(
        { error: "Product is no longer available." },
        { status: 409 }
      );
    }

    const unitPrice = Number(
      product.discount_price ?? product.price
    );

    const quantityNumber = Number(quantity);
    const unitPricePaise = Math.round(unitPrice * 100);
    const expectedAmount = unitPricePaise * quantityNumber;

    if (
      !Number.isSafeInteger(expectedAmount) ||
      expectedAmount <= 0 ||
      expectedAmount !== payment.amount
    ) {
      return NextResponse.json(
        { error: "The paid amount does not match the order." },
        { status: 400 }
      );
    }

    // Check whether this order was already saved.
    const { data: existingOrder, error: existingError } =
      await supabase
        .from("orders")
        .select("id, order_number")
        .eq("order_number", storeOrderId)
        .maybeSingle();

    if (existingError) {
      console.error("Existing order lookup failed:", existingError);

      return NextResponse.json(
        { error: "Unable to verify existing order." },
        { status: 500 }
      );
    }

    let savedOrder = existingOrder;
    let isNewOrder = false;

    if (!savedOrder) {
      const { data: newOrder, error: orderError } = await supabase
        .from("orders")
        .insert({
          order_number: storeOrderId,
          customer_name: customer.name.trim(),
          customer_email: customer.email.trim().toLowerCase(),
          customer_phone: customer.phone.trim(),
          delivery_address: customer.address.trim(),
          delivery_city: customer.city.trim(),
          delivery_state: customer.state.trim(),
          delivery_pincode: customer.pincode.trim(),
          customer_message: customer.message?.trim() || null,
          photos: uploadedPhotos,
          subtotal_paise: expectedAmount,
          total_paise: expectedAmount,
          payment_status: "paid",
          order_status: "pending",
          razorpay_order_id,
          razorpay_payment_id,
        })
        .select("id, order_number")
        .single();

      if (orderError || !newOrder) {
        console.error("Order insertion failed:", orderError);

        return NextResponse.json(
          {
            error:
              "Payment verified, but saving the order failed. Contact support with your Razorpay payment ID.",
          },
          { status: 500 }
        );
      }

      savedOrder = newOrder;
      isNewOrder = true;
    }

    // Ensure the order item exists, including on a retry after
    // an earlier partial order save.
    const { data: existingItem, error: existingItemError } =
      await supabase
        .from("order_items")
        .select("id")
        .eq("order_id", savedOrder.id)
        .maybeSingle();

    if (existingItemError) {
      console.error("Order item lookup failed:", existingItemError);

      return NextResponse.json(
        {
          error: "Payment received, but order details need verification.",
          orderId: savedOrder.order_number,
        },
        { status: 500 }
      );
    }

    if (!existingItem) {
      const { error: itemError } = await supabase
        .from("order_items")
        .insert({
          order_id: savedOrder.id,
          product_id: product.id,
          product_name: product.name,
          product_slug: product.slug,
          quantity: quantityNumber,
          unit_price_paise: unitPricePaise,
          line_total_paise: expectedAmount,
        });

      if (itemError) {
        console.error("Order item insertion failed:", itemError);

        return NextResponse.json(
          {
            error:
              "Payment was received, but order details could not be saved. Contact support.",
            orderId: savedOrder.order_number,
          },
          { status: 500 }
        );
      }
    }

    // Email is sent only after the order and its item are saved.
    // Failed emails are recorded separately from payment status.
    await sendOrderConfirmationEmail(supabase, {
      orderId: savedOrder.id,
      orderNumber: savedOrder.order_number,
      customer,
      productName: product.name,
      quantity: quantityNumber,
      amountPaise: expectedAmount,
    });

    // Telegram notification is sent for newly created orders only.
    if (isNewOrder) {
      try {
        await sendTelegramNotification({
          orderNumber: savedOrder.order_number,
          razorpayOrderId: razorpay_order_id,
          customer,
          productName: product.name,
          quantity: quantityNumber,
          amountPaise: expectedAmount,
          photos: uploadedPhotos,
        });
      } catch (notificationError) {
        console.error(
          "Order saved but Telegram notification failed:",
          notificationError
        );
      }
    }

    return NextResponse.json({
      success: true,
      orderId: savedOrder.order_number,
      alreadyProcessed: !isNewOrder,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
