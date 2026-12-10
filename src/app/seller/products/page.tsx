
import Link from "next/link";
import SellerShell from "@/components/seller/seller-shell";

const products = [
  {
    id: "product-001",
    name: "Personalised Gift Hamper",
    price: 899,
    stock: 8,
    status: "Approved",
    availability: "Available",
  },
  {
    id: "product-002",
    name: "Handmade Greeting Card",
    price: 299,
    stock: 15,
    status: "Pending Review",
    availability: "Available",
  },
  {
    id: "product-003",
    name: "Decorative Candle",
    price: 499,
    stock: 0,
    status: "Changes Requested",
    availability: "Sold Out",
  },
];

export default function SellerProductsPage() {
  return (
    <SellerShell
      title="My Products"
      description="View your submitted products, approval status and inventory."
    >
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-500">
            3 products shown
          </p>
        </div>

        <Link
          href="/seller/products/new"
          className="rounded-lg bg-[#c79a4a] px-5 py-3 text-center text-sm font-medium text-white hover:bg-[#ad8138]"
        >
          + Add New Product
        </Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-4">Product</th>
                <th className="px-6 py-4">Your Price</th>
                <th className="px-6 py-4">Stock</th>
                <th className="px-6 py-4">Approval</th>
                <th className="px-6 py-4">Availability</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-5">
                    <p className="font-medium text-gray-900">
                      {product.name}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {product.id}
                    </p>
                  </td>

                  <td className="px-6 py-5 text-sm text-gray-700">
                    ₹{product.price.toLocaleString("en-IN")}
                  </td>

                  <td className="px-6 py-5 text-sm text-gray-700">
                    {product.stock}
                  </td>

                  <td className="px-6 py-5">
                    <StatusBadge status={product.status} />
                  </td>

                  <td className="px-6 py-5">
                    <StatusBadge status={product.availability} />
                  </td>

                  <td className="px-6 py-5">
                    <Link
                      href={`/seller/products/${product.id}/edit`}
                      className="text-sm font-medium text-[#b18437] hover:underline"
                    >
                      Edit →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h3 className="font-medium text-amber-900">
          Product approval reminder
        </h3>
        <p className="mt-2 text-sm leading-6 text-amber-800">
          Products submitted for review will not appear in the public
          storefront until the administrator approves and publishes them.
        </p>
      </div>

      <p className="mt-4 text-xs text-gray-400">
        Product records shown here are temporary interface data.
      </p>
    </SellerShell>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Approved: "bg-green-100 text-green-700",
    "Pending Review": "bg-amber-100 text-amber-700",
    "Changes Requested": "bg-orange-100 text-orange-700",
    Rejected: "bg-red-100 text-red-700",
    Available: "bg-green-100 text-green-700",
    "Sold Out": "bg-red-100 text-red-700",
  };

  return (
    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${styles[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}
