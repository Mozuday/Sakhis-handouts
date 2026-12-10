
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
  type,
}: {
  value: string;
  type: "payment" | "order";
}) {
  const styles: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    paid: "bg-green-100 text-green-800",
    failed: "bg-red-100 text-red-800",
    refunded: "bg-purple-100 text-purple-800",
    confirmed: "bg-blue-100 text-blue-800",
    processing: "bg-indigo-100 text-indigo-800",
    shipped: "bg-cyan-100 text-cyan-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  const label = value.replaceAll("_", " ");

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium capitalize ${
        styles[value] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {type === "payment" ? label : label}
    </span>
  );
}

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
    <section className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total Orders</p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {totalOrders}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Orders on This Page</p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {orders.length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search order, customer, email or phone..."
          className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
        />

        <select
          value={paymentFilter}
          onChange={(event) => setPaymentFilter(event.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm"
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
          className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm"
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
          className="rounded-lg bg-[#2a1a12] px-5 py-3 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="font-medium text-gray-900">All Orders</h2>
          <p className="mt-1 text-sm text-gray-500">
            Showing {filteredOrders.length} matching orders on this page.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-medium text-gray-900">
              {orders.length === 0
                ? "No orders found"
                : "No matching orders"}
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {orders.length === 0
                ? "Orders will appear here after they are saved to the database."
                : "Try changing your search or filters."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Products</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Fulfilment</th>
                  <th className="px-5 py-4">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="align-top hover:bg-gray-50">
                    <td className="px-5 py-5">
                      <p className="font-medium text-gray-900">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Database ID: {order.id}
                      </p>
                    </td>

                    <td className="px-5 py-5">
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

                    <td className="max-w-xs px-5 py-5">
                      {order.items.length === 0 ? (
                        <span className="text-sm text-gray-400">
                          No item records
                        </span>
                      ) : (
                        <ul className="space-y-2">
                          {order.items.map((item) => (
                            <li key={item.id}>
                              <p className="text-sm font-medium text-gray-800">
                                {item.product_name}
                              </p>
                              <p className="text-xs text-gray-500">
                                Qty: {item.quantity} ×{" "}
                                {formatPrice(item.unit_price_paise)}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>

                    <td className="px-5 py-5 font-medium text-gray-900">
                      {formatPrice(order.total_paise)}
                    </td>

                    <td className="px-5 py-5">
                      <StatusBadge
                        value={order.payment_status}
                        type="payment"
                      />
                    </td>

                    <td className="px-5 py-5">
                      <StatusBadge
                        value={order.order_status}
                        type="order"
                      />
                    </td>

                    <td className="whitespace-nowrap px-5 py-5 text-sm text-gray-500">
                      {formatDate(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Page {page} of {totalPages}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
