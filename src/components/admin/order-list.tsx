
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type OrderItem = {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_slug: string | null;
  quantity: number;
  unit_price_paise: number;
  line_total_paise: number;
};

type Order = {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_city: string;
  delivery_state: string;
  subtotal_paise: number;
  total_paise: number;
  payment_status: string;
  order_status: string;
  created_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  items: OrderItem[];
};

type OrdersResponse = {
  orders: Order[];
  page: number;
  pageSize: number;
  totalOrders: number;
  totalPages: number;
};

type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

const inputClassName =
  "w-full rounded-xl border border-[#e8dfd3] bg-white px-4 py-3 text-sm text-[#2a1a12] outline-none transition focus:border-[#c79a4a] focus:ring-2 focus:ring-[#c79a4a]/10";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

function formatDate(date: string | null) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({
  status,
  type = "order",
}: {
  status: string;
  type?: "order" | "payment";
}) {
  const normalized = status.toLowerCase();

  const colors: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    paid: "bg-green-50 text-green-700 border-green-200",
    confirmed: "bg-blue-50 text-blue-700 border-blue-200",
    processing: "bg-indigo-50 text-indigo-700 border-indigo-200",
    shipped: "bg-purple-50 text-purple-700 border-purple-200",
    delivered: "bg-green-50 text-green-700 border-green-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    failed: "bg-red-50 text-red-700 border-red-200",
    refunded: "bg-gray-100 text-gray-700 border-gray-200",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
        colors[normalized] ??
        "border-gray-200 bg-gray-50 text-gray-600"
      }`}
    >
      {formatStatus(status)}
      {type === "payment" && normalized === "paid" ? " ✓" : ""}
    </span>
  );
}

export default function OrderList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(
    null
  );

  const fetchOrders = useCallback(
    async (showRefresh = false) => {
      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response = await fetch(
          `/api/admin/orders?page=${page}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || result.message || "Unable to load orders."
          );
        }

        const data = result as OrdersResponse;

        setOrders(data.orders ?? []);
        setTotalOrders(data.totalOrders ?? 0);
        setTotalPages(Math.max(1, data.totalPages ?? 1));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading orders."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page]
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateOrderStatus = async (
    orderId: number,
    newStatus: OrderStatus
  ) => {
    const order = orders.find((item) => item.id === orderId);

    if (!order || order.order_status === newStatus) return;

    const confirmed = window.confirm(
      `Change order ${order.order_number} status from "${formatStatus(
        order.order_status
      )}" to "${formatStatus(newStatus)}"?`
    );

    if (!confirmed) return;

    try {
      setUpdatingOrderId(orderId);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          status: newStatus,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Unable to update order status."
        );
      }

      const updatedOrder = result.order;

      setOrders((currentOrders) =>
        currentOrders.map((item) =>
          item.id === orderId
            ? {
                ...item,
                order_status: updatedOrder?.order_status ?? newStatus,
                shipped_at:
                  updatedOrder?.shipped_at ?? item.shipped_at,
                delivered_at:
                  updatedOrder?.delivered_at ?? item.delivered_at,
                cancelled_at:
                  updatedOrder?.cancelled_at ?? item.cancelled_at,
              }
            : item
        )
      );

      setSuccessMessage(
        `Order ${order.order_number} updated to ${formatStatus(newStatus)}.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the order."
      );

      // Restore the displayed status from the server.
      await fetchOrders(true);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        order.order_number?.toLowerCase().includes(query) ||
        order.customer_name?.toLowerCase().includes(query) ||
        order.customer_email?.toLowerCase().includes(query) ||
        order.customer_phone?.toLowerCase().includes(query);

      const matchesPayment =
        paymentFilter === "all" ||
        order.payment_status?.toLowerCase() === paymentFilter;

      const matchesStatus =
        statusFilter === "all" ||
        order.order_status?.toLowerCase() === statusFilter;

      return matchesSearch && matchesPayment && matchesStatus;
    });
  }, [orders, search, paymentFilter, statusFilter]);

  const firstOrderNumber =
    totalOrders === 0 ? 0 : (page - 1) * 50 + 1;

  const lastOrderNumber = Math.min(page * 50, totalOrders);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#eee5d9] bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Total Orders
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#2a1a12]">
            {totalOrders}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            All orders received
          </p>
        </div>

        <div className="rounded-2xl border border-[#eee5d9] bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Orders on This Page
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#2a1a12]">
            {orders.length}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            Page {page} of {totalPages}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#eee5d9] bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#2a1a12]">
              All Orders
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Search, filter and manage customer orders.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchOrders(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8dfd3] px-4 py-2.5 text-sm font-medium text-[#2a1a12] transition hover:bg-[#faf7f2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={refreshing ? "animate-spin" : ""}>
              ↻
            </span>
            {refreshing ? "Refreshing..." : "Refresh Orders"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-1">
            <label
              htmlFor="order-search"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-gray-500"
            >
              Search Orders
            </label>

            <input
              id="order-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Order number, name, email, phone..."
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="payment-filter"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-gray-500"
            >
              Payment Status
            </label>

            <select
              id="payment-filter"
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
              className={inputClassName}
            >
              <option value="all">All Payments</option>

              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="order-status-filter"
              className="mb-2 block text-xs font-medium uppercase tracking-wider text-gray-500"
            >
              Fulfilment Status
            </label>

            <select
              id="order-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClassName}
            >
              <option value="all">All Statuses</option>

              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <span>{successMessage}</span>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
            className="font-semibold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Orders table */}
      <div className="overflow-hidden rounded-2xl border border-[#eee5d9] bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-[#eee5d9] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h3 className="font-semibold text-[#2a1a12]">
              Order Records
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Showing {filteredOrders.length} of {orders.length} orders on this page
            </p>
          </div>

          <p className="text-xs text-gray-400">
            {totalOrders > 0
              ? `Orders ${firstOrderNumber}–${lastOrderNumber} of ${totalOrders}`
              : "No orders available"}
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#e8dfd3] border-t-[#c79a4a]" />

              <p className="mt-4 text-sm text-gray-500">
                Loading orders...
              </p>
            </div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#faf7f2] text-2xl text-[#c79a4a]">
              {orders.length === 0 ? "□" : "⌕"}
            </div>

            <h3 className="mt-4 font-semibold text-[#2a1a12]">
              {orders.length === 0
                ? "No orders yet"
                : "No matching orders"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-gray-500">
              {orders.length === 0
                ? "Customer orders will appear here once they are placed."
                : "Try changing your search or filters to find the order."}
            </p>

            {(search || paymentFilter !== "all" || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPaymentFilter("all");
                  setStatusFilter("all");
                }}
                className="mt-4 text-sm font-medium text-[#a4772d] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1220px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#eee5d9] bg-[#faf7f2]">
                  {[
                    "Order",
                    "Customer",
                    "Products",
                    "Total",
                    "Payment",
                    "Fulfilment",
                    "Date",
                    "Update Status",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f1ece5]">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="align-top transition hover:bg-[#fdfbf8]"
                  >
                    {/* Order */}
                    <td className="px-5 py-5">
                      <p className="whitespace-nowrap text-sm font-semibold text-[#2a1a12]">
                        {order.order_number}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        ID: {order.id}
                      </p>
                    </td>

                    {/* Customer */}
                    <td className="max-w-56 px-5 py-5">
                      <p className="text-sm font-medium text-[#2a1a12]">
                        {order.customer_name}
                      </p>

                      <a
                        href={`mailto:${order.customer_email}`}
                        className="mt-1 block break-all text-xs text-gray-500 hover:text-[#a4772d]"
                      >
                        {order.customer_email}
                      </a>

                      <a
                        href={`tel:${order.customer_phone}`}
                        className="mt-1 block text-xs text-gray-500 hover:text-[#a4772d]"
                      >
                        {order.customer_phone}
                      </a>

                      <p className="mt-2 text-xs text-gray-400">
                        {order.delivery_city}, {order.delivery_state}
                      </p>
                    </td>

                    {/* Products */}
                    <td className="max-w-64 px-5 py-5">
                      {order.items?.length ? (
                        <div className="space-y-3">
                          {order.items.map((item) => (
                            <div key={item.id}>
                              <p className="text-sm font-medium text-[#2a1a12]">
                                {item.product_name}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                Qty: {item.quantity} ×{" "}
                                {formatCurrency(item.unit_price_paise)}
                              </p>

                              <p className="mt-1 text-xs font-medium text-gray-600">
                                {formatCurrency(item.line_total_paise)}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">
                          No product details
                        </span>
                      )}
                    </td>

                    {/* Total */}
                    <td className="whitespace-nowrap px-5 py-5">
                      <p className="text-sm font-semibold text-[#2a1a12]">
                        {formatCurrency(order.total_paise)}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        Subtotal: {formatCurrency(order.subtotal_paise)}
                      </p>
                    </td>

                    {/* Payment */}
                    <td className="px-5 py-5">
                      <StatusBadge
                        status={order.payment_status}
                        type="payment"
                      />
                    </td>

                    {/* Fulfilment */}
                    <td className="px-5 py-5">
                      <StatusBadge status={order.order_status} />

                      {order.shipped_at && (
                        <p className="mt-2 whitespace-nowrap text-xs text-gray-400">
                          Shipped: {formatDate(order.shipped_at)}
                        </p>
                      )}

                      {order.delivered_at && (
                        <p className="mt-1 whitespace-nowrap text-xs text-gray-400">
                          Delivered: {formatDate(order.delivered_at)}
                        </p>
                      )}

                      {order.cancelled_at && (
                        <p className="mt-1 whitespace-nowrap text-xs text-red-500">
                          Cancelled: {formatDate(order.cancelled_at)}
                        </p>
                      )}
                    </td>

                    {/* Date */}
                    <td className="whitespace-nowrap px-5 py-5">
                      <p className="text-sm text-[#2a1a12]">
                        {formatDate(order.created_at)}
                      </p>
                    </td>

                    {/* Update Status */}
                    <td className="min-w-52 px-5 py-5">
                      <select
                        aria-label={`Update status for order ${order.order_number}`}
                        value={order.order_status}
                        disabled={updatingOrderId !== null}
                        onChange={(event) =>
                          updateOrderStatus(
                            order.id,
                            event.target.value as OrderStatus
                          )
                        }
                        className={`${inputClassName} min-w-44 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {formatStatus(status)}
                          </option>
                        ))}
                      </select>

                      {updatingOrderId === order.id && (
                        <p className="mt-2 text-xs text-[#a4772d]">
                          Updating status...
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-4 border-t border-[#eee5d9] px-5 py-4 sm:flex-row sm:px-6">
            <p className="text-xs text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-xl border border-[#e8dfd3] px-4 py-2 text-sm font-medium text-[#2a1a12] transition hover:bg-[#faf7f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="min-w-10 text-center text-sm font-medium text-[#2a1a12]">
                {page}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  )
                }
                className="rounded-xl border border-[#e8dfd3] px-4 py-2 text-sm font-medium text-[#2a1a12] transition hover:bg-[#faf7f2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
