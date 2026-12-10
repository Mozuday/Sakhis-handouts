
import Link from "next/link";
import AdminNavigation from "@/components/admin/admin-navigation";

type ProductStatus =
  | "Pending"
  | "Under Review"
  | "Approved"
  | "Changes Requested"
  | "Rejected";

type Product = {
  id: string;
  name: string;
  seller: string;
  sellerType: string;
  price: number;
  stock: number;
  status: ProductStatus;
  published: boolean;
};

const products: Product[] = [
  {
    id: "product-001",
    name: "Handmade Floral Greeting Card",
    seller: "Sakhi's Handouts",
    sellerType: "Platform",
    price: 299,
    stock: 15,
    status: "Approved",
    published: true,
  },
  {
    id: "product-002",
    name: "Personalised Gift Hamper",
    seller: "External Seller",
    sellerType: "Seller",
    price: 899,
    stock: 8,
    status: "Pending",
    published: false,
  },
  {
    id: "product-003",
    name: "Handcrafted Decorative Candle",
    seller: "External Seller",
    sellerType: "Seller",
    price: 499,
    stock: 0,
    status: "Under Review",
    published: false,
  },
];

const filters = [
  "All",
  "Pending",
  "Under Review",
  "Approved",
  "Changes Requested",
  "Rejected",
];

export default function AdminProductsPage() {
  return (
    <main className="min-h-screen bg-[#faf9f6] px-6 py-16">
      <AdminNavigation />
      <div className="mx-auto max-w-7xl">

        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
              Administration
            </p>

            <h1 className="text-4xl font-medium text-gray-900">
              Product Management
            </h1>

            <p className="mt-3 text-gray-500">
              Review and manage products across your marketplace.
            </p>
          </div>

          <Link
            href="/admin"
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Products" value="03" />
          <StatCard title="Pending Review" value="01" />
          <StatCard title="Approved" value="01" />
          <StatCard title="Unpublished" value="02" />
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {filters.map((filter) => (
            <Link
              key={filter}
              href={`/admin/products?status=${encodeURIComponent(filter)}`}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-600 transition hover:border-[#c79a4a] hover:text-[#a77b31]"
            >
              {filter}
            </Link>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-6 py-5">
            <h2 className="text-lg font-medium text-gray-900">
              All Products
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Product review and publishing overview.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Seller</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Stock</th>
                  <th className="px-6 py-4">Approval</th>
                  <th className="px-6 py-4">Publishing</th>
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
                        ID: {product.id}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <p className="text-sm font-medium text-gray-800">
                        {product.seller}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {product.sellerType}
                      </p>
                    </td>

                    <td className="px-6 py-5 text-sm text-gray-700">
                      ₹{product.price.toLocaleString("en-IN")}
                    </td>

                    <td className="px-6 py-5 text-sm text-gray-700">
                      {product.stock === 0 ? (
                        <span className="font-medium text-red-600">
                          Sold Out
                        </span>
                      ) : (
                        product.stock
                      )}
                    </td>

                    <td className="px-6 py-5">
                      <StatusBadge status={product.status} />
                    </td>

                    <td className="px-6 py-5">
                      <StatusBadge
                        status={product.published ? "Published" : "Unpublished"}
                      />
                    </td>

                    <td className="px-6 py-5">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-sm font-medium text-[#b18437] hover:underline"
                      >
                        Review →
                      </Link>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <p className="mt-4 text-xs text-gray-400">
          This page currently displays sample interface records.
        </p>

      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-3 text-3xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-amber-100 text-amber-700",
    "Under Review": "bg-blue-100 text-blue-700",
    Approved: "bg-green-100 text-green-700",
    "Changes Requested": "bg-orange-100 text-orange-700",
    Rejected: "bg-red-100 text-red-700",
    Published: "bg-green-100 text-green-700",
    Unpublished: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}
