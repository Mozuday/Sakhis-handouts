
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Seller = {
  id: number;
  business_name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: "pending" | "active" | "suspended";
  is_platform: boolean;
  created_at: string;
  user_id: string | null;
  product_count: number;
};

type SellerResponse = {
  success: boolean;
  message?: string;
  sellers?: Seller[];
  stats?: {
    total: number;
    active: number;
    pending: number;
    suspended: number;
  };
};

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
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

export default function SellerList() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    pending: 0,
    suspended: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSellers() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/admin/sellers", {
          method: "GET",
          cache: "no-store",
        });

        const result: SellerResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load sellers.");
        }

        if (!cancelled) {
          setSellers(result.sellers ?? []);
          setStats(
            result.stats ?? {
              total: 0,
              active: 0,
              pending: 0,
              suspended: 0,
            }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSellers();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
            Administration
          </p>

          <h1 className="text-4xl font-medium text-gray-900">
            Seller Management
          </h1>

          <p className="mt-3 text-gray-500">
            Manage seller accounts and monitor their activity.
          </p>
        </div>

        <Link
          href="/admin/sellers/new"
          className="inline-flex items-center justify-center rounded-md bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#ad8138]"
        >
          + Add New Seller
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Sellers" value={stats.total} />
        <StatCard title="Active Sellers" value={stats.active} />
        <StatCard title="Pending Sellers" value={stats.pending} />
        <StatCard title="Suspended Sellers" value={stats.suspended} />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-medium text-gray-900">
              All Sellers
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Seller accounts registered on your marketplace.
            </p>
          </div>

          {!loading && (
            <span className="text-sm text-gray-500">
              {sellers.length} records
            </span>
          )}
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-gray-500">
            Loading sellers...
          </div>
        ) : sellers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-medium text-gray-900">No sellers found</p>
            <p className="mt-2 text-sm text-gray-500">
              Create your first seller account to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Seller</th>
                  <th className="px-6 py-4">Products</th>
                  <th className="px-6 py-4">Account</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Created</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {sellers.map((seller) => (
                  <tr key={seller.id} className="transition hover:bg-gray-50">
                    <td className="px-6 py-5">
                      <p className="font-medium text-gray-900">
                        {seller.business_name}
                        {seller.is_platform && (
                          <span className="ml-2 rounded bg-[#f6eddd] px-2 py-1 text-[10px] font-semibold uppercase text-[#936b2d]">
                            Platform
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {seller.email}
                      </p>
                      {seller.contact_name && (
                        <p className="mt-1 text-xs text-gray-400">
                          {seller.contact_name}
                        </p>
                      )}
                    </td>

                    <td className="px-6 py-5 text-sm font-medium text-gray-700">
                      {seller.product_count}
                    </td>

                    <td className="px-6 py-5 text-sm text-gray-600">
                      {seller.user_id ? "Account linked" : "Not invited"}
                    </td>

                    <td className="px-6 py-5">
                      <StatusBadge status={seller.status} />
                    </td>

                    <td className="px-6 py-5 text-sm text-gray-500">
                      {new Date(seller.created_at).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
