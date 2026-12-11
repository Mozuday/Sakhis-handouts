
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SellerShell from "@/components/seller/seller-shell";

type ReviewStatus =
  | "pending_review"
  | "under_review"
  | "approved"
  | "changes_requested"
  | "rejected";

type Availability = "available" | "sold_out";

interface SellerProduct {
  id: number;
  name: string;
  category: string;
  image: string;
  seller_price: number;
  stock: number;
  availability: Availability;
  review_status: ReviewStatus;
  review_feedback: string | null;
  submitted_at: string;
  product_id: number | null;
}

interface LiveProduct {
  id: number;
  name: string;
  slug: string;
  category: string;
  image: string;
  active: boolean;
  availability: Availability;
  created_at: string | null;
}

const reviewLabels: Record<ReviewStatus, string> = {
  pending_review: "Pending Review",
  under_review: "Under Review",
  approved: "Approved",
  changes_requested: "Changes Requested",
  rejected: "Rejected",
};

export default function SellerProductsPage() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [liveProducts, setLiveProducts] = useState<LiveProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/seller/products", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load your products.");
        }

        setProducts(
          Array.isArray(result.products) ? result.products : []
        );

        setLiveProducts(
          Array.isArray(result.liveProducts) ? result.liveProducts : []
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading products."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, []);

  return (
    <SellerShell
      title="My Products"
      description="View your submitted products, approval status and live marketplace inventory."
    >
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-500">
            {loading
              ? "Loading products..."
              : `${products.length} submission${products.length === 1 ? "" : "s"} · ${liveProducts.length} live product${liveProducts.length === 1 ? "" : "s"}`}
          </p>
        </div>

        <Link
          href="/seller/products/new"
          className="rounded-lg bg-[#c79a4a] px-5 py-3 text-center text-sm font-medium text-white hover:bg-[#ad8138]"
        >
          + Add New Product
        </Link>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 text-sm font-medium text-red-800 underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Loading your products...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Products could not be loaded.
        </div>
      ) : (
        <>
          {/* Live marketplace products */}
          <section className="mb-8 overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Live Marketplace Products
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Products approved and added to the public marketplace.
                  </p>
                </div>

                <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                  {liveProducts.length} Live Products
                </span>
              </div>
            </div>

            {liveProducts.length === 0 ? (
              <div className="p-10 text-center">
                <h3 className="font-medium text-gray-900">
                  No live products yet
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Products will appear here after the administrator approves
                  and publishes them.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-4">Product</th>
                      <th className="px-6 py-4">Publication</th>
                      <th className="px-6 py-4">Availability</th>
                      <th className="px-6 py-4">Product ID</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {liveProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            {product.image && (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-12 w-12 rounded-lg border border-gray-100 object-cover"
                              />
                            )}

                            <div>
                              <p className="font-medium text-gray-900">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                {product.category}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <StatusBadge
                            status={
                              product.active ? "Published" : "Unpublished"
                            }
                          />
                        </td>

                        <td className="px-6 py-5">
                          <StatusBadge
                            status={
                              product.availability === "available"
                                ? "Available"
                                : "Sold Out"
                            }
                          />
                        </td>

                        <td className="px-6 py-5 text-sm text-gray-500">
                          #{product.id}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
              <p className="text-xs leading-5 text-gray-500">
                Live product availability and publication status are managed
                by the administrator. You can view these statuses but cannot
                change them here.
              </p>
            </div>
          </section>

          {/* Seller submissions */}
          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Submitted Products
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Track your submitted products and their review progress.
              </p>
            </div>

            {products.length === 0 ? (
              <div className="p-10 text-center">
                <h3 className="font-medium text-gray-900">
                  No products submitted yet
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Add your first product to submit it for administrator review.
                </p>
                <Link
                  href="/seller/products/new"
                  className="mt-5 inline-block rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white hover:bg-[#ad8138]"
                >
                  Add Your First Product
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-4">Product</th>
                      <th className="px-6 py-4">Your Price</th>
                      <th className="px-6 py-4">Proposed Stock</th>
                      <th className="px-6 py-4">Approval</th>
                      <th className="px-6 py-4">Proposed Availability</th>
                      <th className="px-6 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            {product.image && (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-12 w-12 rounded-lg border border-gray-100 object-cover"
                              />
                            )}

                            <div>
                              <p className="font-medium text-gray-900">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                Submission #{product.id}
                              </p>
                              <p className="mt-1 text-xs text-gray-400">
                                {product.category}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5 text-sm text-gray-700">
                          ₹{Number(product.seller_price).toLocaleString("en-IN")}
                        </td>

                        <td className="px-6 py-5 text-sm text-gray-700">
                          {product.stock}
                        </td>

                        <td className="px-6 py-5">
                          <StatusBadge
                            status={
                              reviewLabels[product.review_status] ??
                              product.review_status
                            }
                          />
                        </td>

                        <td className="px-6 py-5">
                          <StatusBadge
                            status={
                              product.availability === "available"
                                ? "Available"
                                : "Sold Out"
                            }
                          />
                        </td>

                        <td className="px-6 py-5">
                          {product.review_status === "changes_requested" ? (
                            <Link
                              href={`/seller/products/${product.id}/edit`}
                              className="text-sm font-medium text-[#b18437] hover:underline"
                            >
                              Edit →
                            </Link>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h3 className="font-medium text-amber-900">
          Product approval reminder
        </h3>
        <p className="mt-2 text-sm leading-6 text-amber-800">
          Products submitted for review will not appear in the public
          storefront until the administrator approves and publishes them.
          Your proposed price and availability are not automatically the
          final customer-facing values.
        </p>
      </div>
    </SellerShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Approved: "bg-green-100 text-green-700",
    "Pending Review": "bg-amber-100 text-amber-700",
    "Under Review": "bg-blue-100 text-blue-700",
    "Changes Requested": "bg-orange-100 text-orange-700",
    Rejected: "bg-red-100 text-red-700",
    Available: "bg-green-100 text-green-700",
    "Sold Out": "bg-red-100 text-red-700",
    Published: "bg-green-100 text-green-700",
    Unpublished: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}
