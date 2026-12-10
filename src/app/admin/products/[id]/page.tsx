
import Link from "next/link";
import { notFound } from "next/navigation";
import AdminNavigation from "@/components/admin/admin-navigation";

const sampleProducts = {
  "product-001": {
    name: "Handmade Floral Greeting Card",
    seller: "Sakhi's Handouts",
    sellerPrice: 249,
    customerPrice: 299,
    stock: 15,
    description:
      "A handmade greeting card designed for special occasions and personalised messages.",
    status: "Approved",
    availability: "Available",
    published: true,
  },
  "product-002": {
    name: "Personalised Gift Hamper",
    seller: "External Seller",
    sellerPrice: 750,
    customerPrice: 899,
    stock: 8,
    description:
      "A personalised gift hamper containing selected gifts and decorative items.",
    status: "Pending",
    availability: "Available",
    published: false,
  },
  "product-003": {
    name: "Handcrafted Decorative Candle",
    seller: "External Seller",
    sellerPrice: 399,
    customerPrice: 499,
    stock: 0,
    description:
      "A handcrafted decorative candle suitable for gifting and home decoration.",
    status: "Under Review",
    availability: "Sold Out",
    published: false,
  },
};

export default async function AdminProductReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const product = sampleProducts[id as keyof typeof sampleProducts];

  if (!product) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#faf9f6] px-6 py-16">
      <AdminNavigation />
      <div className="mx-auto max-w-5xl">

        <Link
          href="/admin/products"
          className="text-sm text-gray-500 hover:text-gray-900"
        >
          ← Back to Products
        </Link>

        <div className="mb-10 mt-8">
          <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
            Product Administration
          </p>

          <h1 className="text-4xl font-medium text-gray-900">
            Product Review
          </h1>

          <p className="mt-3 text-gray-500">
            Review product details, pricing and availability.
          </p>
        </div>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-medium text-gray-900">
              {product.name}
            </h2>

            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
              {product.status}
            </span>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex min-h-64 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Product Image Preview
                </p>
                <p className="mt-2 text-xs text-gray-400">
                  Actual seller images will appear here after database integration.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <Info label="Product Name" value={product.name} />
              <Info label="Seller" value={product.seller} />
              <Info label="Seller Submitted Price" value={`₹${product.sellerPrice}`} />
              <Info label="Customer Price" value={`₹${product.customerPrice}`} />
              <Info label="Stock Quantity" value={String(product.stock)} />
              <Info label="Availability" value={product.availability} />
              <Info label="Publishing Status" value={product.published ? "Published" : "Unpublished"} />
            </div>
          </div>

          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="mb-3 font-medium text-gray-900">
              Product Description
            </h3>

            <p className="text-sm leading-7 text-gray-600">
              {product.description}
            </p>
          </div>
        </section>

        <form className="mt-8 space-y-8 rounded-xl border border-gray-200 bg-white p-6 sm:p-8">

          <section>
            <h2 className="mb-5 text-xl font-medium text-gray-900">
              Pricing Configuration
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Seller Price (₹)" name="sellerPrice" value={product.sellerPrice} />

              <Field label="Customer Selling Price (₹)" name="customerPrice" value={product.customerPrice} />

              <Field label="Platform Fee (₹)" name="platformFee" value={0} />

              <Field label="Delivery Charge (₹)" name="deliveryCharge" value={0} />

              <Field label="GST Rate (%)" name="gstRate" value={0} />
            </div>

            <p className="mt-4 text-xs leading-5 text-gray-500">
              Final pricing and GST treatment must be configured according to the product's actual tax classification. These sample values do not calculate or save a tax-inclusive price.
            </p>
          </section>

          <section className="border-t border-gray-100 pt-6">
            <h2 className="mb-5 text-xl font-medium text-gray-900">
              Inventory & Availability
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Stock Quantity" name="stock" value={product.stock} />

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Admin Availability Override
                </label>

                <select
                  name="adminOverride"
                  defaultValue="none"
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
                >
                  <option value="none">No Override</option>
                  <option value="available">Force Available</option>
                  <option value="sold_out">Force Sold Out</option>
                </select>
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-500">
              Zero stock always means Sold Out, even if an availability override is set to Available.
            </p>
          </section>

          <section className="border-t border-gray-100 pt-6">
            <h2 className="mb-5 text-xl font-medium text-gray-900">
              Review Decision
            </h2>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Admin Notes
              </label>

              <textarea
                name="adminNotes"
                rows={4}
                placeholder="Write feedback or instructions for the seller..."
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
              />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-lg bg-green-700 px-5 py-3 text-sm font-medium text-white opacity-60"
              >
                Approve Product
              </button>

              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-lg bg-orange-600 px-5 py-3 text-sm font-medium text-white opacity-60"
              >
                Request Changes
              </button>

              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-lg bg-red-600 px-5 py-3 text-sm font-medium text-white opacity-60"
              >
                Reject Product
              </button>
            </div>
          </section>

          <section className="border-t border-gray-100 pt-6">
            <h2 className="mb-4 text-xl font-medium text-gray-900">
              Storefront Publishing
            </h2>

            <label className="flex items-center gap-3 text-sm text-gray-700">
              <input
                type="checkbox"
                name="published"
                defaultChecked={product.published}
                disabled
                className="h-4 w-4 accent-[#c79a4a]"
              />
              Publish this product on the storefront
            </label>

            <p className="mt-2 text-xs text-gray-500">
              Only approved, active and non-deleted products can be published.
            </p>
          </section>

          <div className="border-t border-gray-100 pt-6">
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white opacity-60 sm:w-auto"
            >
              Save Changes (Coming Soon)
            </button>
          </div>

        </form>
      </div>
    </main>
  );
}

function Field({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: number;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <input
        id={name}
        name={name}
        type="number"
        min="0"
        step="0.01"
        defaultValue={value}
        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
      />
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-gray-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-medium text-gray-800">
        {value}
      </p>
    </div>
  );
}
