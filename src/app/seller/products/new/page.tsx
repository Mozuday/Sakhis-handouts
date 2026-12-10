
import Link from "next/link";
import SellerShell from "@/components/seller/seller-shell";

export default function NewSellerProductPage() {
  return (
    <SellerShell
      title="Add New Product"
      description="Submit a product for administrator review and approval."
    >
      <form className="space-y-8">

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-6 text-lg font-medium text-gray-900">
            Basic Information
          </h2>

          <div className="space-y-5">
            <Field
              label="Product Name"
              name="name"
              placeholder="Enter product name"
              required
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="mb-2 block text-sm font-medium text-gray-700">
                  Category
                </label>

                <select
                  id="category"
                  name="category"
                  required
                  defaultValue=""
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
                >
                  <option value="" disabled>Select category</option>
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
                placeholder="Optional product code"
              />
            </div>

            <div>
              <label htmlFor="description" className="mb-2 block text-sm font-medium text-gray-700">
                Product Description
              </label>

              <textarea
                id="description"
                name="description"
                rows={5}
                required
                placeholder="Describe the product, materials, size and other important details..."
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-2 text-lg font-medium text-gray-900">
            Product Images
          </h2>

          <p className="mb-5 text-sm text-gray-500">
            Select clear product photos. You can select multiple images.
          </p>

          <label
            htmlFor="images"
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center transition hover:border-[#c79a4a]"
          >
            <span className="text-sm font-medium text-gray-700">
              Click to select product images
            </span>

            <span className="mt-2 text-xs text-gray-400">
              JPG, PNG or WebP
            </span>

            <input
              id="images"
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="mt-5 max-w-full text-sm text-gray-500"
            />
          </label>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-6 text-lg font-medium text-gray-900">
            Pricing and Inventory
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Your Selling Price (₹)"
              name="sellerPrice"
              type="number"
              placeholder="0.00"
              required
            />

            <Field
              label="Available Quantity"
              name="stock"
              type="number"
              placeholder="0"
              required
            />
          </div>

          <div className="mt-5">
            <label htmlFor="availability" className="mb-2 block text-sm font-medium text-gray-700">
              Availability
            </label>

            <select
              id="availability"
              name="availability"
              defaultValue="available"
              className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
            >
              <option value="available">Available</option>
              <option value="sold_out">Sold Out</option>
            </select>
          </div>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            The price you enter is your submitted seller price. The
            administrator controls the final customer-facing price.
          </p>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-3 text-lg font-medium text-gray-900">
            Submission
          </h2>

          <p className="text-sm leading-6 text-gray-500">
            Once submitted, your product will be sent for administrator
            review. You may receive a request to make changes before approval.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
              Submit for Review (Coming Soon)
            </button>
          </div>
        </section>

      </form>
    </SellerShell>
  );
}

function Field({
  label,
  name,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  placeholder: string;
  type?: string;
  required?: boolean;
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
        placeholder={placeholder}
        required={required}
        min={type === "number" ? "0" : undefined}
        step={type === "number" ? "0.01" : undefined}
        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
      />
    </div>
  );
}
