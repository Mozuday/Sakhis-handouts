
import Link from "next/link";
import OrderList from "@/components/admin/order-list";
import AdminNavigation from "@/components/admin/admin-navigation";

export default function AdminOrdersPage() {
  return (
    <main className="min-h-screen bg-[#faf9f6] px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <AdminNavigation />
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
              Administration
            </p>

            <h1 className="text-4xl font-medium text-gray-900">
              Order Management
            </h1>

            <p className="mt-3 text-gray-500">
              Monitor customer orders, payments and fulfilment.
            </p>
          </div>

          <Link
            href="/admin"
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <OrderList />
      </div>
    </main>
  );
}
