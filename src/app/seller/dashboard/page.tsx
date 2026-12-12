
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

interface SellerProduct {
  id: number;
  name: string;
  category: string;
  review_status: ReviewStatus;
  submitted_at: string;
}

interface LiveProduct {
  id: number;
  name: string;
  slug: string;
  active: boolean;
  created_at: string | null;
}

interface DashboardData {
  products: SellerProduct[];
  liveProducts: LiveProduct[];
}

const reviewLabels: Record<ReviewStatus, string> = {
  pending_review: "Pending Review",
  under_review: "Under Review",
  approved: "Approved",
  changes_requested: "Changes Requested",
  rejected: "Rejected",
};

export default function SellerDashboardPage() {
  const [data, setData] = useState<DashboardData>({
    products: [],
    liveProducts: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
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
          throw new Error(
            result.message || "Unable to load dashboard data."
          );
        }

        setData({
          products: Array.isArray(result.products)
            ? result.products
            : [],
          liveProducts: Array.isArray(result.liveProducts)
            ? result.liveProducts
            : [],
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading your dashboard."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, []);

  const { products, liveProducts } = data;

  const approved = products.filter(
    (product) => product.review_status === "approved"
  ).length;

  const pending = products.filter(
    (product) =>
      product.review_status === "pending_review" ||
      product.review_status === "under_review"
  ).length;

  const changesRequested = products.filter(
    (product) => product.review_status === "changes_requested"
  ).length;

  const recentProducts = [...products]
    .sort(
      (a, b) =>
        new Date(b.submitted_at).getTime() -
        new Date(a.submitted_at).getTime()
    )
    .slice(0, 5);

  return (
    <SellerShell
      title="Dashboard"
      description="Manage your products and monitor their approval progress."
    >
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

      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          title="Total Submissions"
          value={loading ? "—" : products.length}
        />
        <Stat
          title="Approved"
          value={loading ? "—" : approved}
        />
        <Stat
          title="Pending Review"
          value={loading ? "—" : pending}
        />
        <Stat
          title="Changes Requested"
          value={loading ? "—" : changesRequested}
        />
      </section>

      <section className="mb-8 grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-gray-900">
            Product Management
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Submit new products and manage your existing product
            submissions.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/seller/products/new"
              className="rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#ad8138]"
            >
              + Add Product
            </Link>

            <Link
              href="/seller/products"
              className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              View Products
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-semibold text-gray-900">
            Marketplace Overview
          </h2>

          <p className="mt-2 text-sm leading-6 text-gray-500">
            Your products currently published in the marketplace.
          </p>

          <div className="mt-6">
            <p className="text-4xl font-semibold text-gray-900">
              {loading ? "—" : liveProducts.length}
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Live marketplace products
            </p>
          </div>

          <Link
            href="/seller/products"
            className="mt-5 inline-block text-sm font-medium text-[#b18437] hover:underline"
          >
            View marketplace products →
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Recent Submissions
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your latest product submissions and their review status.
            </p>
          </div>

          <Link
            href="/seller/products"
            className="text-sm font-medium text-[#b18437] hover:underline"
          >
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading your submissions...
          </div>
        ) : error ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Submissions could not be loaded.
          </div>
        ) : recentProducts.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-medium text-gray-900">
              No submissions yet
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Your submitted products will appear here.
            </p>
            <Link
              href="/seller/products/new"
              className="mt-5 inline-block rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white hover:bg-[#ad8138]"
            >
              Add Your First Product
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentProducts.map((product) => (
              <div
                key={product.id}
                className="flex flex-col justify-between gap-3 px-6 py-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {product.name}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {product.category} · Submission #{product.id}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {formatDate(product.submitted_at)}
                  </p>
                </div>

                <StatusBadge
                  status={reviewLabels[product.review_status] ?? product.review_status}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="font-semibold text-amber-900">
          Product Approval Information
        </h2>
        <p className="mt-2 text-sm leading-6 text-amber-800">
          Submitted products are reviewed by the administrator.
          Only approved and published products appear in the public
          storefront. The administrator controls final pricing
          and publication.
        </p>
      </section>
    </SellerShell>
  );
}

function Stat({
  title,
  value,
}: {
  title: string;
  value: number | string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-3 text-3xl font-semibold text-gray-900">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    "Pending Review": "bg-amber-100 text-amber-700",
    "Under Review": "bg-blue-100 text-blue-700",
    Approved: "bg-green-100 text-green-700",
    "Changes Requested": "bg-orange-100 text-orange-700",
    Rejected: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`w-fit whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
