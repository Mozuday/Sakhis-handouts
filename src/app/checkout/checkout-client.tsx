"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

declare global {
  interface Window {
    Razorpay: any;
  }
}

type Product = {
  id: number;
  name: string;
  slug: string;
  price: number;
  discount_price: number | null;
  image: string | null;
  availability?: string;
  active?: boolean;
};

type CustomerForm = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  message: string;
};

const initialForm: CustomerForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  message: "",
};

async function loadRazorpayScript() {
  if (window.Razorpay) return true;

  return new Promise<boolean>((resolve) => {
    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () =>
        resolve(Boolean(window.Razorpay))
      );
      existingScript.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("product");

  const [quantity, setQuantity] = useState(1);
  const [processingOrder, setProcessingOrder] = useState(false);
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [productLoading, setProductLoading] = useState(true);
  const [form, setForm] = useState<CustomerForm>(initialForm);
  const [photos, setPhotos] = useState<File[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      if (!slug) {
        setProductLoading(false);
        return;
      }

      setProductLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .single();

      if (cancelled) return;

      if (error || !data) {
        console.error("Product loading error:", error);
        setProduct(null);
      } else {
        setProduct(data as Product);
      }

      setProductLoading(false);
    }

    void fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function uploadPhotos(): Promise<string[]> {
    const cloudName =
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset =
      process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

    if (!photos.length) return [];

    if (!cloudName || !uploadPreset) {
      throw new Error("Photo upload is not configured.");
    }

    const urls: string[] = [];

    for (const photo of photos) {
      if (!photo.type.startsWith("image/")) {
        throw new Error("Only image files can be uploaded.");
      }

      const data = new FormData();
      data.append("file", photo);
      data.append("upload_preset", uploadPreset);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: data,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.secure_url) {
        throw new Error(
          result.error?.message || "Unable to upload a photo."
        );
      }

      urls.push(result.secure_url);
    }

    return urls;
  }

  function validateForm() {
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.pincode.trim()
    ) {
      alert("Please complete all required delivery details.");
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      alert("Please enter a valid email address.");
      return false;
    }

    if (form.phone.replace(/\D/g, "").length < 10) {
      alert("Please enter a valid phone number.");
      return false;
    }

    if (!/^\d{6}$/.test(form.pincode.trim())) {
      alert("Please enter a valid 6-digit pincode.");
      return false;
    }

    return true;
  }

  async function handleSubmit() {
    if (loading || processingOrder) return;

    if (!product) {
      alert("Product not found.");
      return;
    }

    if (
      product.active === false ||
      product.availability === "sold_out"
    ) {
      alert("This product is currently unavailable.");
      return;
    }

    if (!validateForm()) return;

    setLoading(true);

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error("Unable to load Razorpay Checkout.");
      }

      // Upload customization photos.
      const uploadedPhotos = await uploadPhotos();

      // Create order using server-side product pricing.
      const orderResponse = await fetch("/api/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productSlug: product.slug,
          quantity,
        }),
      });

      const order = await orderResponse.json();

      if (!orderResponse.ok || !order.id) {
        throw new Error(
          order.error || "Unable to create payment order."
        );
      }

      const razorpayKey =
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!razorpayKey) {
        throw new Error("Razorpay public key is missing.");
      }

      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: order.currency,
        name: "Sakhi's Handouts",
        description: product.name,
        order_id: order.id,

        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },

        notes: {
          store_order_id: order.store_order_id,
        },

        theme: {
          color: "#2a1a12",
        },

        handler: async (response: any) => {
          setProcessingOrder(true);

          try {
            const verificationResponse = await fetch(
              "/api/razorpay",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  storeOrderId: order.store_order_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  productSlug: product.slug,
                  quantity,
                  customer: form,
                  photos: uploadedPhotos,
                }),
              }
            );

            const verification = await verificationResponse.json();

            if (
              !verificationResponse.ok ||
              !verification.success ||
              !verification.orderId
            ) {
              throw new Error(
                verification.error ||
                  "Payment verification failed. Please contact support."
              );
            }

            window.location.href =
              `/thank-you?order=${encodeURIComponent(
                verification.orderId
              )}`;
          } catch (error) {
            console.error("Payment verification error:", error);

            setProcessingOrder(false);

            alert(
              error instanceof Error
                ? error.message
                : "Payment verification failed. Please contact support."
            );
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setProcessingOrder(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response: any) => {
        setLoading(false);
        setProcessingOrder(false);

        console.error(
          "Razorpay payment failed:",
          response?.error
        );

        alert(
          response?.error?.description ||
            "Payment failed. Please try again."
        );
      });

      setLoading(false);
      razorpay.open();
    } catch (error) {
      console.error("Checkout error:", error);

      setLoading(false);
      setProcessingOrder(false);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to continue to payment."
      );
    }
  }

  if (processingOrder) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-6">
        <div className="rounded-3xl bg-white p-10 text-center shadow-lg">
          <div className="mx-auto mb-6 h-12 w-12 animate-spin rounded-full border-4 border-[#2a1a12] border-t-transparent" />

          <h2 className="text-2xl font-semibold">
            Confirming Your Payment
          </h2>

          <p className="mt-3 text-black/70">
            Please wait while we verify your payment and save your order.
          </p>

          <p className="mt-2 text-sm text-black/50">
            Do not refresh or close this page.
          </p>
        </div>
      </div>
    );
  }

  if (productLoading) {
    return (
      <div className="p-20 text-center">
        Loading Product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-20 text-center">
        Product not found.
      </div>
    );
  }

  const unitPrice = Number(
    product.discount_price ?? product.price
  );

  const total = unitPrice * quantity;

  const unavailable =
    product.active === false ||
    product.availability === "sold_out";

  return (
    <section className="min-h-screen bg-[#faf7f2] px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-12 text-center text-5xl font-light">
          Personalize Your Gift
        </h1>

        <div className="grid gap-10 lg:grid-cols-2">
          <div className="rounded-[32px] bg-white p-8 shadow-sm">
            <h2 className="mb-8 text-3xl font-medium">
              Order Summary
            </h2>

            {product.image && (
              <img
                src={product.image}
                alt={product.name}
                className="mb-6 h-64 w-full rounded-2xl object-cover"
              />
            )}

            <h3 className="text-2xl font-medium">
              {product.name}
            </h3>

            <div className="mt-8 space-y-5 border-b border-t py-6">
              <div className="flex items-center justify-between">
                <span className="text-black/60">Product</span>
                <span className="text-right font-medium">
                  {product.name}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-black/60">Quantity</span>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={loading || unavailable}
                    onClick={() =>
                      setQuantity((q) => Math.max(1, q - 1))
                    }
                    className="h-9 w-9 rounded-full border disabled:opacity-40"
                  >
                    -
                  </button>

                  <span className="w-8 text-center font-semibold">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    disabled={loading || unavailable}
                    onClick={() =>
                      setQuantity((q) => Math.min(10, q + 1))
                    }
                    className="h-9 w-9 rounded-full border disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-black/60">Delivery</span>
                <span className="font-medium text-green-600">
                  FREE
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-black/60">Price</span>
                <span>₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <span className="text-2xl font-semibold">
                Total
              </span>

              <span className="text-3xl font-bold">
                ₹{total.toLocaleString("en-IN")}
              </span>
            </div>

            {unavailable && (
              <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                This product is currently sold out or unavailable.
              </p>
            )}
          </div>

          <div className="rounded-[32px] bg-white p-8">
            <h2 className="mb-6 text-2xl">
              Delivery Details
            </h2>

            <input
              name="name"
              placeholder="Full Name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              className="mb-4 w-full rounded-xl border p-4"
            />

            <input
              name="email"
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              className="mb-4 w-full rounded-xl border p-4"
            />

            <input
              name="phone"
              type="tel"
              placeholder="Phone"
              value={form.phone}
              onChange={handleChange}
              autoComplete="tel"
              className="mb-4 w-full rounded-xl border p-4"
            />

            <textarea
              name="address"
              placeholder="Address"
              value={form.address}
              onChange={handleChange}
              autoComplete="street-address"
              className="mb-4 w-full rounded-xl border p-4"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                name="city"
                placeholder="City"
                value={form.city}
                onChange={handleChange}
                autoComplete="address-level2"
                className="min-w-0 rounded-xl border p-4"
              />

              <input
                name="state"
                placeholder="State"
                value={form.state}
                onChange={handleChange}
                autoComplete="address-level1"
                className="min-w-0 rounded-xl border p-4"
              />

              <input
                name="pincode"
                placeholder="Pincode"
                value={form.pincode}
                onChange={handleChange}
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                className="min-w-0 rounded-xl border p-4"
              />
            </div>

            <label className="mt-6 block cursor-pointer rounded-xl border-2 border-dashed p-6 text-center">
              {photos.length
                ? `${photos.length} Photos Selected ✅`
                : "Upload Photos"}

              <input
                type="file"
                multiple
                accept="image/*"
                hidden
                onChange={(e) => {
                  setPhotos(Array.from(e.target.files || []));
                }}
              />
            </label>

            <textarea
              name="message"
              placeholder="Custom Message"
              value={form.message}
              onChange={handleChange}
              className="mt-5 w-full rounded-xl border p-4"
            />

            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || unavailable}
              className="mt-6 w-full rounded-full bg-[#2a1a12] py-4 text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Preparing Payment..."
                : unavailable
                  ? "Currently Unavailable"
                  : "Continue To Payment"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}