
import Link from "next/link";
import { notFound } from "next/navigation";
import SellerShell from "@/components/seller/seller-shell";

const products = {
  "product-001": {
    name: "Personalised Gift Hamper",
    category: "gifts",
    sku: "GH-001",
    description: "A personalised gift hamper containing selected gifts and decorative items.",
    price: 899,
    stock: 8,
    availability: "available",
    status: "Approved",
  },
  "product-002": {
    name: "Handmade Greeting Card",
    category: "greeting-cards",
    sku: "GC-002",
    description: "A handmade greeting card for special occasions.",
    price: 299,
    stock: 15,
    availability: "available",
    status: "Pending Review",
  },
  "product-003": {
    name: "Decorative Candle",
    category: "candles",
    sku: "DC-003",
    description: "A handcrafted decorative candle.",
    price: 499,
    stock: 0,
    availability: "sold_out",
    status: "Changes Requested",
  },
};

export default async function EditSellerProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const product = products[id as keyof typeof products];

  if (!product) {
    notFound();
  }

  return (
    <SellerShell
      title="Edit Product"
      description="Update your product information and inventory."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5">
        <div>
          <p className="text-xs uppercase tracking-wider text-gray-400">
            Product ID
          </p>
          <p className="mt-1 font-medium text-gray-800">{id}</p>
        </div>

        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
          {product.status}
        </span>
      </div>

      {product.status === "Changes Requested" && (
        <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-5">
          <h2 className="font-medium text-orange-900">
            Administrator Feedback
          </h2>
          <p className="mt-2 text-sm leading-6 text-orange-800">
            Please review the requested changes and update your product
            before resubmitting it.
          </p>
          <p className="mt-2 text-xs text-orange-700">
            Actual feedback will be displayed here after database integration.
          </p>
        </div>
      )}

      <form className="space-y-8">

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-6 text-lg font-medium text-gray-900">
            Product Information
          </h2>

          <div className="space-y-5">
            <Field
              label="Product Name"
              name="name"
              defaultValue={product.name}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="mb-2 block text-sm font-medium text-gray-700">
                  Category
                </label>

                <select
                  id="category"
                  name="category"
                  defaultValue={product.category}
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
                >
                  <option value="gifts">Gifts</option>
                  <option value="handmade">Handmade Crafts</option>
                  <option value="candles">Candles</option>
                  <option value="greeting-cards">Greeting Cards</option>
                  <option value="chocolates">Chocolates and Sweets</option>
                  <option value="cosmetics">Cosmetics and Skincare</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <Field
                label="SKU / Product Code"
                name="sku"
                defaultValue={product.sku}
              />
            </div>

            <div>
              <label htmlFor="description" className="mb-2 block text-sm font-medium text-gray-700">
                Description
              </label>

              <textarea
                id="description"
                name="description"
                rows={5}
                defaultValue={product.description}
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-5 text-lg font-medium text-gray-900">
            Product Images
          </h2>

          <p className="text-sm text-gray-500">
            Existing image previews and image replacement will be enabled
            when product storage is connected.
          </p>

          <label
            htmlFor="images"
            className="mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-10 text-center hover:border-[#c79a4a]"
          >
            <span className="text-sm font-medium text-gray-700">
              Select replacement images
            </span>

            <input
              id="images"
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="mt-4 max-w-full text-sm text-gray-500"
            />
          </label>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-5 text-lg font-medium text-gray-900">
            Price and Inventory
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Your Submitted Price (₹)"
              name="sellerPrice"
              type="number"
              defaultValue={String(product.price)}
            />

            <Field
              label="Stock Quantity"
              name="stock"
              type="number"
              defaultValue={String(product.stock)}
            />
          </div>

          <div className="mt-5">
            <label htmlFor="availability" className="mb-2 block text-sm font-medium text-gray-700">
              Availability
            </label>

            <select
              id="availability"
              name="availability"
              defaultValue={product.availability}
              className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
            >
              <option value="available">Available</option>
              <option value="sold_out">Sold Out</option>
            </select>
          </div>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            Your changes to an approved product may require another
            administrator review. The administrator controls final pricing
            and publishing.
          </p>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/seller/products"
            className="rounded-lg border border-gray-200 px-6 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white opacity-60"
          >
            Save Changes (Coming Soon)
          </button>
        </div>

      </form>
    </SellerShell>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        min={type === "number" ? "0" : undefined}
        step={type === "number" ? "0.01" : undefined}
        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
      />
    </div>
  );
}
