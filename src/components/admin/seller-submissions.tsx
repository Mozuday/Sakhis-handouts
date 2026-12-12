
"use client";

import { useCallback, useEffect, useState } from "react";

type ReviewStatus =
  | "pending_review"
  | "under_review"
  | "approved"
  | "changes_requested"
  | "rejected";

type Submission = {
  id: number;
  seller_id: number;
  product_id: number | null;
  name: string;
  category: string;
  sku: string | null;
  description: string;
  image: string;
  images: string[];
  seller_price: number;
  stock: number;
  availability: "available" | "sold_out";
  review_status: ReviewStatus;
  review_feedback: string | null;
  approved_price: number | null;
  approved_discount_price: number | null;
  submitted_at: string;
  created_at: string;
  seller: {
    business_name: string;
    contact_name: string;
    email: string;
  } | null;
};

type Filter = "all" | ReviewStatus;
type Action =
  | "approve"
  | "request_changes"
  | "reject"
  | "mark_under_review";

const filters: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending_review" },
  { label: "Under Review", value: "under_review" },
  { label: "Approved", value: "approved" },
  { label: "Changes Requested", value: "changes_requested" },
  { label: "Rejected", value: "rejected" },
];

const statusLabels: Record<ReviewStatus, string> = {
  pending_review: "Pending Review",
  under_review: "Under Review",
  approved: "Approved",
  changes_requested: "Changes Requested",
  rejected: "Rejected",
};

const statusStyles: Record<ReviewStatus, string> = {
  pending_review: "bg-amber-100 text-amber-800",
  under_review: "bg-blue-100 text-blue-800",
  approved: "bg-green-100 text-green-800",
  changes_requested: "bg-orange-100 text-orange-800",
  rejected: "bg-red-100 text-red-800",
};

function formatDate(value: string) {
  if (!value) return "Date unavailable";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function money(value: number | null) {
  if (value === null) return "—";
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

export default function SellerSubmissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [approvedPrice, setApprovedPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadSubmissions = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/admin/product-submissions", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load submissions.");
      }

      setSubmissions(result.submissions ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load seller submissions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  function toggleDetails(item: Submission) {
    if (expandedId === item.id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(item.id);
    setApprovedPrice(
      String(item.approved_price ?? item.seller_price ?? "")
    );
    setDiscountPrice(
      item.approved_discount_price
        ? String(item.approved_discount_price)
        : ""
    );
    setFeedback(item.review_feedback ?? "");
    setError("");
    setNotice("");
  }

  async function reviewSubmission(
    item: Submission,
    action: Action
  ) {
    setError("");
    setNotice("");

    const payload: {
      action: Action;
      approved_price?: number;
      approved_discount_price?: number;
      feedback?: string;
    } = { action };

    if (action === "approve") {
      const price = Number(approvedPrice);
      const discount = discountPrice.trim() === ""
        ? 0
        : Number(discountPrice);

      if (!Number.isSafeInteger(price) || price <= 0) {
        setError("Enter a valid final customer price.");
        return;
      }

      if (
        !Number.isSafeInteger(discount) ||
        discount < 0 ||
        (discount > 0 && discount >= price)
      ) {
        setError("Discount must be zero or less than the final price.");
        return;
      }

      payload.approved_price = price;
      payload.approved_discount_price = discount;
    }

    if (action === "request_changes" || action === "reject") {
      if (feedback.trim().length < 5) {
        setError("Please enter at least 5 characters of feedback.");
        return;
      }

      payload.feedback = feedback.trim();
    }

    if (action === "mark_under_review" && feedback.trim()) {
      payload.feedback = feedback.trim();
    }

    const confirmation =
      action === "approve"
        ? `Publish "${item.name}" at ${money(Number(approvedPrice))}?`
        : action === "reject"
          ? `Reject "${item.name}"?`
          : action === "request_changes"
            ? `Request changes for "${item.name}"?`
            : `Move "${item.name}" to Under Review?`;

    if (!window.confirm(confirmation)) return;

    try {
      setBusyId(item.id);

      const response = await fetch(
        `/api/admin/product-submissions/${item.id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Review action failed.");
      }

      setNotice(result.message || "Review updated successfully.");
      setExpandedId(null);
      await loadSubmissions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to process review."
      );
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = submissions.filter(
    (item) => item.review_status === "pending_review"
  ).length;

  const underReviewCount = submissions.filter(
    (item) => item.review_status === "under_review"
  ).length;

  const approvedCount = submissions.filter(
    (item) => item.review_status === "approved"
  ).length;

  const filtered = submissions.filter(
    (item) => filter === "all" || item.review_status === filter
  );

  return (
    <section className="mt-12 rounded-[32px] border border-[#e8dfd2] bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-[#c79a4a]">
            Marketplace
          </p>
          <h2 className="mt-2 text-2xl font-medium text-[#1f1a17]">
            Seller Submissions
          </h2>
          <p className="mt-2 text-sm text-black/50">
            Review, approve and manage products submitted by marketplace sellers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadSubmissions();
          }}
          disabled={loading || busyId !== null}
          className="rounded-full border border-[#e8dfd2] px-5 py-3 text-sm font-medium text-[#2a1a12] hover:bg-[#faf7f2] disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total Submissions" value={submissions.length} />
        <Stat label="Pending" value={pendingCount} tone="amber" />
        <Stat label="Under Review" value={underReviewCount} tone="blue" />
        <Stat label="Approved" value={approvedCount} tone="green" />
      </div>

      <div className="mt-7 flex gap-2 overflow-x-auto pb-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ${
              filter === item.value
                ? "bg-[#2a1a12] text-white"
                : "border border-[#e8dfd2] text-gray-600 hover:bg-[#faf7f2]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <Message tone="error">{error}</Message>}
      {notice && <Message tone="success">{notice}</Message>}

      {loading ? (
        <div className="py-12 text-center text-sm text-gray-500">
          Loading seller submissions...
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl bg-[#faf7f2] px-5 py-12 text-center">
          <p className="text-lg font-medium text-[#2a1a12]">
            No submissions found
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Seller product submissions will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filtered.map((item) => {
            const expanded = expandedId === item.id;
            const busy = busyId === item.id;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[#e8dfd2] p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-28 w-28 rounded-xl border border-gray-100 object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-medium text-[#2a1a12]">
                        {item.name}
                      </h3>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[item.review_status]}`}
                      >
                        {statusLabels[item.review_status]}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-gray-500">
                      {item.category}
                      {item.sku ? ` · SKU: ${item.sku}` : ""}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      <span>
                        Seller price: <strong>{money(item.seller_price)}</strong>
                      </span>
                      <span>
                        Proposed stock: <strong>{item.stock}</strong>
                      </span>
                      <span>
                        Submission: <strong>#{item.id}</strong>
                      </span>
                    </div>

                    <div className="mt-3 rounded-xl bg-[#faf7f2] p-3 text-sm">
                      <p className="font-medium text-[#2a1a12]">
                        {item.seller?.business_name ?? `Seller #${item.seller_id}`}
                      </p>
                      <p className="mt-1 text-gray-600">
                        {item.seller?.contact_name ?? "Contact unavailable"}
                        {item.seller?.email ? ` · ${item.seller.email}` : ""}
                      </p>
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      Submitted: {formatDate(item.submitted_at || item.created_at)}
                    </p>
                  </div>

                  <div className="flex items-start">
                    <button
                      type="button"
                      onClick={() => toggleDetails(item)}
                      className="rounded-full border border-[#e8dfd2] px-5 py-2.5 text-sm font-medium text-[#2a1a12] hover:bg-[#faf7f2]"
                    >
                      {expanded ? "Close Details" : "Review Product"}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="mt-5 border-t border-[#eee7de] pt-5">
                    <h4 className="font-medium text-[#2a1a12]">
                      Product Description
                    </h4>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                      {item.description}
                    </p>

                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      <Info label="Availability">
                        {item.availability === "sold_out" ? "Sold Out" : "Available"}
                      </Info>
                      <Info label="Linked Product ID">
                        {item.product_id ? `#${item.product_id}` : "Not published"}
                      </Info>
                      <Info label="Seller ID">{item.seller_id}</Info>
                    </div>

                    {item.images?.length > 0 && (
                      <div className="mt-5">
                        <h4 className="mb-3 font-medium text-[#2a1a12]">
                          Product Images
                        </h4>
                        <div className="flex flex-wrap gap-3">
                          {item.images.map((url, index) => (
                            <a
                              key={`${item.id}-${index}`}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={url}
                                alt={`${item.name} ${index + 1}`}
                                className="h-24 w-24 rounded-xl border border-gray-200 object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {item.review_feedback && (
                      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <p className="text-sm font-medium text-amber-900">
                          Previous Review Feedback
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-amber-800">
                          {item.review_feedback}
                        </p>
                      </div>
                    )}

                    {item.review_status !== "approved" &&
                    item.review_status !== "rejected" ? (
                      <div className="mt-6 rounded-2xl border border-[#e8dfd2] bg-[#fdfbf8] p-4 sm:p-5">
                        <h4 className="font-semibold text-[#2a1a12]">
                          Administrator Review
                        </h4>
                        <p className="mt-1 text-sm text-gray-500">
                          Set the final customer-facing price before publishing.
                        </p>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <label className="block text-sm font-medium text-gray-700">
                            Final Customer Price (₹)
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={approvedPrice}
                              onChange={(e) => setApprovedPrice(e.target.value)}
                              className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#c79a4a]"
                              placeholder="Enter final price"
                            />
                          </label>

                          <label className="block text-sm font-medium text-gray-700">
                            Discount Price (₹)
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={discountPrice}
                              onChange={(e) => setDiscountPrice(e.target.value)}
                              className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#c79a4a]"
                              placeholder="0 = no discount"
                            />
                          </label>
                        </div>

                        <label className="mt-4 block text-sm font-medium text-gray-700">
                          Feedback / Reason
                          <textarea
                            rows={3}
                            maxLength={3000}
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-[#c79a4a]"
                            placeholder="Explain what needs to change, or why this submission is rejected..."
                          />
                        </label>

                        <div className="mt-5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy || busyId !== null}
                            onClick={() => void reviewSubmission(item, "approve")}
                            className="rounded-lg bg-green-700 px-4 py-3 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
                          >
                            {busy ? "Processing..." : "Approve & Publish"}
                          </button>

                          <button
                            type="button"
                            disabled={busy || busyId !== null}
                            onClick={() => void reviewSubmission(item, "request_changes")}
                            className="rounded-lg bg-orange-600 px-4 py-3 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
                          >
                            Request Changes
                          </button>

                          <button
                            type="button"
                            disabled={busy || busyId !== null}
                            onClick={() => void reviewSubmission(item, "reject")}
                            className="rounded-lg bg-red-700 px-4 py-3 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-50"
                          >
                            Reject
                          </button>

                          <button
                            type="button"
                            disabled={busy || busyId !== null}
                            onClick={() => void reviewSubmission(item, "mark_under_review")}
                            className="rounded-lg border border-blue-200 px-4 py-3 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                          >
                            Mark Under Review
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5 rounded-xl bg-gray-50 p-4 text-sm text-gray-600">
                        {item.review_status === "approved"
                          ? `Published customer price: ${money(item.approved_price)} · Discount price: ${money(item.approved_discount_price)}`
                          : "This submission has been rejected and cannot be approved again."}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "amber" | "blue" | "green";
}) {
  const styles = {
    neutral: "bg-[#faf7f2] text-[#2a1a12]",
    amber: "bg-amber-50 text-amber-900",
    blue: "bg-blue-50 text-blue-900",
    green: "bg-green-50 text-green-900",
  };

  return (
    <div className={`rounded-2xl p-4 ${styles[tone]}`}>
      <p className="text-sm opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-[#faf7f2] p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 font-medium text-[#2a1a12]">{children}</p>
    </div>
  );
}

function Message({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={`mt-5 rounded-xl border p-4 text-sm ${
        tone === "error"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-green-200 bg-green-50 text-green-700"
      }`}
    >
      {children}
    </div>
  );
}
