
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
  items: OrderItem[];
};

type OrdersResponse = {
  success: boolean;
  message?: string;
  orders?: Order[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

function formatPrice(paise: number) {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({
  value,
}: {
  value: string;
}) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 ring-amber-200",
    paid: "bg-green-50 text-green-700 ring-green-200",
    failed: "bg-red-50 text-red-700 ring-red-200",
    refunded: "bg-purple-50 text-purple-700 ring-purple-200",
    confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
    processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    shipped: "bg-cyan-50 text-cyan-700 ring-cyan-200",
    delivered: "bg-green-50 text-green-700 ring-green-200",
    cancelled: "bg-red-50 text-red-700 ring-red-200",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium capitalize ring-1 ring-inset ${
        styles[value] ?? "bg-gray-50 text-gray-600 ring-gray-200"
      }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

const inputClassName =
  "min-w-0 w-full rounded-xl border border-[#e8dfd2] bg-white px-4 py-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#c79a4a] focus:ring-2 focus:ring-[#c79a4a]/10";

export default function OrderList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const loadOrders = useCallback(async (currentPage: number) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/orders?page=${currentPage}`,
        { cache: "no-store" }
      );

      const result: OrdersResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load orders.");
      }

      setOrders(result.orders ?? []);
      setTotalPages(result.pagination?.totalPages ?? 1);
      setTotalOrders(result.pagination?.total ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders(page);
  }, [page, loadOrders]);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          order.order_number,
          order.customer_name,
          order.customer_email,
          order.customer_phone,
        ].some((value) => value?.toLowerCase().includes(normalizedSearch));

      const matchesPayment =
        paymentFilter === "all" ||
        order.payment_status === paymentFilter;

      const matchesStatus =
        statusFilter === "all" ||
        order.order_status === statusFilter;

      return matchesSearch && matchesPayment && matchesStatus;
    });
  }, [orders, search, paymentFilter, statusFilter]);

  return (
    <section className="space-y-7">
      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[24px] border border-[#e8dfd2] bg-white p-6 sm:p-7">
          <p className="text-sm font-medium text-gray-500">
            Total Orders
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#2a1a12] sm:text-4xl">
            {loading && totalOrders === 0 ? "—" : totalOrders}
          </p>

          <p className="mt-2 text-xs text-gray-400">
            All orders recorded in the system
          </p>
        </div>

        <div className="rounded-[24px] border border-[#e8dfd2] bg-white p-6 sm:p-7">
          <p className="text-sm font-medium text-gray-500">
            Orders on This Page
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#2a1a12] sm:text-4xl">
            {loading ? "—" : orders.length}
          </p>

          <p className="mt-2 text-xs text-gray-400">
            Current page records
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="rounded-[24px] border border-[#e8dfd2] bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-medium text-[#2a1a12]">
            Find Orders
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Search and filter your customer orders.
          </p>
        </div>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_200px_200px_auto]">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order, customer, email or phone..."
            aria-label="Search orders"
            className={inputClassName}
          />

          <select
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
            aria-label="Filter by payment status"
            className={inputClassName}
          >
            <option value="all">All payment statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by order status"
            className={inputClassName}
          >
            <option value="all">All order statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={() => void loadOrders(page)}
            disabled={loading}
            className="rounded-xl bg-[#2a1a12] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#493326] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => void loadOrders(page)}
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Orders table */}
      <div className="overflow-hidden rounded-[24px] border border-[#e8dfd2] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#eee8df] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <h2 className="text-xl font-medium text-[#2a1a12]">
              All Orders
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Showing {filteredOrders.length} matching orders on this page.
            </p>
          </div>

          <span className="w-fit rounded-full bg-[#f6eddd] px-4 py-2 text-xs font-medium text-[#936b2d]">
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <p className="text-sm text-gray-500">
              Loading orders...
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f6eddd] text-[#936b2d]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 4h8M8 2h8v4H8zM5 4h14v17H5zM8 11h8M8 15h5"
                />
              </svg>
            </div>

            <h3 className="mt-4 font-medium text-[#2a1a12]">
              {orders.length === 0
                ? "No orders found"
                : "No matching orders"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              {orders.length === 0
                ? "Orders will appear here after they are saved to the database."
                : "Try changing your search or filters to find the order you need."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-[#faf7f2] text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">
                <tr>
                  <th className="px-5 py-4 sm:px-6">Order</th>
                  <th className="px-5 py-4 sm:px-6">Customer</th>
                  <th className="px-5 py-4 sm:px-6">Products</th>
                  <th className="px-5 py-4 sm:px-6">Total</th>
                  <th className="px-5 py-4 sm:px-6">Payment</th>
                  <th className="px-5 py-4 sm:px-6">Fulfilment</th>
                  <th className="px-5 py-4 sm:px-6">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0ebe4]">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="align-top transition-colors hover:bg-[#fdfbf8]"
                  >
                    <td className="px-5 py-5 sm:px-6">
                      <p className="font-semibold text-[#2a1a12]">
                        {order.order_number}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        ID: {order.id}
                      </p>
                    </td>

                    <td className="px-5 py-5 sm:px-6">
                      <p className="font-medium text-gray-900">
                        {order.customer_name}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {order.customer_email}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {order.customer_phone}
                      </p>

                      <p className="mt-2 text-xs text-gray-400">
                        {order.delivery_city}, {order.delivery_state}
                      </p>
                    </td>

                    <td className="max-w-xs px-5 py-5 sm:px-6">
                      {order.items.length === 0 ? (
                        <span className="text-sm text-gray-400">
                          No item records
                        </span>
                      ) : (
                        <ul className="space-y-3">
                          {order.items.map((item) => (
                            <li key={item.id}>
                              <p className="text-sm font-medium text-gray-800">
                                {item.product_name}
                              </p>

                              <p className="mt-1 text-xs text-gray-500">
                                Qty: {item.quantity} ×{" "}
                                {formatPrice(item.unit_price_paise)}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-5 font-semibold text-[#2a1a12] sm:px-6">
                      {formatPrice(order.total_paise)}
                    </td>

                    <td className="px-5 py-5 sm:px-6">
                      <StatusBadge value={order.payment_status} />
                    </td>

                    <td className="px-5 py-5 sm:px-6">
                      <StatusBadge value={order.order_status} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-500 sm:px-6">
                      {formatDate(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-4 rounded-[20px] border border-[#e8dfd2] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">
          Page <span className="font-semibold text-[#2a1a12]">{page}</span> of{" "}
          <span className="font-semibold text-[#2a1a12]">{totalPages}</span>
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
            className="flex-1 rounded-xl border border-[#e8dfd2] px-5 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-[#faf7f2] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            Previous
          </button>

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
            className="flex-1 rounded-xl bg-[#2a1a12] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#493326] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
