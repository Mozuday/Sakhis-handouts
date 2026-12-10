
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type SellerStatusActionsProps = {
  sellerId: number;
  status: "pending" | "active" | "suspended";
};

type UpdateStatusResponse = {
  success?: boolean;
  message?: string;
};

export default function SellerStatusActions({
  sellerId,
  status,
}: SellerStatusActionsProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function updateStatus(
    newStatus: "active" | "suspended"
  ) {
    if (loading) return;

    const action =
      newStatus === "active" ? "activate" : "suspend";

    const confirmed = window.confirm(
      newStatus === "active"
        ? "Are you sure you want to activate this seller?"
        : "Are you sure you want to suspend this seller?"
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/sellers/${sellerId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const result: UpdateStatusResponse = await response
        .json()
        .catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || `Unable to ${action} seller.`
        );
      }

      setMessage(result.message || "Seller status updated successfully.");

      // Refresh server-rendered seller details.
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-5">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {status === "pending" && (
          <button
            type="button"
            onClick={() => updateStatus("active")}
            disabled={loading}
            className="rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Processing..." : "Activate Seller"}
          </button>
        )}

        {status === "suspended" && (
          <button
            type="button"
            onClick={() => updateStatus("active")}
            disabled={loading}
            className="rounded-lg bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Processing..." : "Reactivate Seller"}
          </button>
        )}

        {status === "active" && (
          <button
            type="button"
            onClick={() => updateStatus("suspended")}
            disabled={loading}
            className="rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Processing..." : "Suspend Seller"}
          </button>
        )}
      </div>
    </div>
  );
}
