
import Link from "next/link";
import SellerShell from "@/components/seller/seller-shell";

const recentProducts = [
  {
    name: "Personalised Gift Hamper",
    date: "Recently submitted",
    status: "Pending Review",
  },
  {
    name: "Handmade Greeting Card",
    date: "Recently updated",
    status: "Approved",
  },
  {
    name: "Decorative Candle",
    date: "Recently submitted",
    status: "Changes Requested",
  },
];

export default function SellerDashboardPage() {
  return (
    <SellerShell
      title="Dashboard"
      description="Monitor your products, inventory and approval progress."
    >
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Total Products" value="12" />
        <Stat title="Approved" value="08" />
        <Stat title="Pending Review" value="03" />
        <Stat title="Changes Requested" value="01" />
      </div>

      <div className="mb-8 grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-medium text-gray-900">
            Product Management
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Add new products or update your existing product information.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/seller/products/new"
              className="rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white hover:bg-[#ad8138]"
            >
              + Add Product
            </Link>

            <Link
              href="/seller/products"
              className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              View Products
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-medium text-gray-900">
            Important Reminders
          </h2>

          <ul className="mt-4 space-y-3 text-sm leading-6 text-gray-600">
            <li>• Keep product prices and descriptions accurate.</li>
            <li>• Update stock when products are sold.</li>
            <li>• Review admin feedback on submitted products.</li>
            <li>• Only approved and published products appear in the store.</li>
          </ul>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 px-6 py-5">
          <h2 className="text-lg font-medium text-gray-900">
            Recent Products
          </h2>
        </div>

        <div className="divide-y divide-gray-100">
          {recentProducts.map((product) => (
            <div
              key={product.name}
              className="flex flex-col justify-between gap-3 px-6 py-5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {product.name}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {product.date}
                </p>
              </div>

              <StatusBadge status={product.status} />
            </div>
          ))}
        </div>
      </section>

      <p className="mt-4 text-xs text-gray-400">
        Statistics and recent products are temporary interface data.
      </p>
    </SellerShell>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-3 text-3xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    "Pending Review": "bg-amber-100 text-amber-700",
    Approved: "bg-green-100 text-green-700",
    "Changes Requested": "bg-orange-100 text-orange-700",
    Rejected: "bg-red-100 text-red-700",
  };

  return (
    <span className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${styles[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}
