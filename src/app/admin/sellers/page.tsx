
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface Seller {
  id: number;
  business_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: "pending" | "active" | "suspended";
  is_platform: boolean;
  created_at: string;
  product_count: number;
}

export default function AdminSellersPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingSeller, setDeletingSeller] = useState<Seller | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadSellers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/sellers", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load sellers.");
      }

      setSellers(result.sellers ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSellers();
  }, [loadSellers]);

  const handleDeleteSeller = async () => {
    if (!deletingSeller || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const response = await fetch(
        `/api/admin/sellers/${deletingSeller.id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to delete seller.");
      }

      setDeletingSeller(null);
      await loadSellers();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setDeleting(false);
    }
  };

  const totalSellers = sellers.length;
  const activeSellers = sellers.filter(
    (seller) => seller.status === "active"
  ).length;
  const pendingSellers = sellers.filter(
    (seller) => seller.status === "pending"
  ).length;
  const suspendedSellers = sellers.filter(
    (seller) => seller.status === "suspended"
  ).length;

  return (
    <main className="min-h-screen bg-[#faf9f6] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
              Administration
            </p>

            <h1 className="text-3xl font-medium text-gray-900 sm:text-4xl">
              Seller Management
            </h1>

            <p className="mt-3 text-gray-500">
              Manage seller accounts and monitor their activity.
            </p>
          </div>

          <Link
            href="/admin/sellers/new"
            className="inline-flex items-center justify-center rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#ad8138]"
          >
            + Add New Seller
          </Link>
        </div>

        {error && (
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{error}</p>

            <button
              type="button"
              onClick={() => void loadSellers()}
              className="text-sm font-semibold text-red-700 hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Sellers" value={loading ? "—" : totalSellers} />
          <StatCard title="Active Sellers" value={loading ? "—" : activeSellers} />
          <StatCard title="Pending Sellers" value={loading ? "—" : pendingSellers} />
          <StatCard title="Suspended Sellers" value={loading ? "—" : suspendedSellers} />
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-col gap-2 border-b border-gray-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-medium text-gray-900">
                All Sellers
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {loading
                  ? "Loading seller records..."
                  : `${totalSellers} seller records`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadSellers()}
              disabled={loading}
              className="text-sm font-medium text-[#a77a31] hover:underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Seller</th>
                  <th className="px-6 py-4">Products</th>
                  <th className="px-6 py-4">Account Type</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-sm text-gray-500"
                    >
                      Loading sellers...
                    </td>
                  </tr>
                ) : sellers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-sm text-gray-500"
                    >
                      No sellers found. Add your first seller to get started.
                    </td>
                  </tr>
                ) : (
                  sellers.map((seller) => (
                    <tr key={seller.id} className="transition hover:bg-gray-50">
                      <td className="px-6 py-5">
                        <p className="font-medium text-gray-900">
                          {seller.business_name}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {seller.email}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {seller.contact_name}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-sm font-medium text-gray-700">
                        {seller.product_count}
                      </td>

                      <td className="px-6 py-5">
                        {seller.is_platform ? (
                          <span className="rounded-full bg-[#f6eddd] px-3 py-1 text-xs font-medium text-[#936b2d]">
                            Platform
                          </span>
                        ) : (
                          <span className="text-sm text-gray-600">
                            Independent
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-5">
                        <StatusBadge status={seller.status} />
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-4">
                          <Link
                            href={`/admin/sellers/${seller.id}`}
                            className="whitespace-nowrap text-sm font-medium text-[#b18437] hover:underline"
                          >
                            View Details
                          </Link>

                          {seller.status === "pending" &&
                            !seller.is_platform && (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError("");
                                  setDeletingSeller(seller);
                                }}
                                className="whitespace-nowrap text-sm font-medium text-red-600 hover:text-red-800 hover:underline"
                              >
                                Delete
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-8">
          <Link
            href="/admin"
            className="text-sm text-gray-500 hover:text-gray-900"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      {deletingSeller && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !deleting
            ) {
              setDeletingSeller(null);
              setDeleteError("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-seller-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-6 w-6"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 11v5m4-5v5"
                />
              </svg>
            </div>

            <h2
              id="delete-seller-title"
              className="text-xl font-semibold text-gray-900"
            >
              Delete seller?
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              You are about to permanently delete{" "}
              <strong className="text-gray-900">
                {deletingSeller.business_name}
              </strong>{" "}
              and its seller profile.
            </p>

            <p className="mt-2 text-sm leading-6 text-red-600">
              This action cannot be undone. The server will verify that this
              seller has no linked account, products, submissions, or orders.
            </p>

            {deleteError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {deleteError}
              </div>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeletingSeller(null);
                  setDeleteError("");
                }}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDeleteSeller()}
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Yes, Delete Seller"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number | string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-3 text-3xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: Seller["status"] }) {
  const styles = {
    active: "bg-green-100 text-green-700",
    pending: "bg-amber-100 text-amber-700",
    suspended: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}
