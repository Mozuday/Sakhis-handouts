
"use client";

import { useState, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SellerShell from "@/components/seller/seller-shell";

const categories = [
  "Photo Frames",
  "Parents Gifts",
  "Couple Gifts",
  "Birthday Gifts",
  "Gift Hampers",
  "Mini Album",
  "Custom Gifts",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 10;

export default function NewSellerProductPage() {
  const router = useRouter();

  const [images, setImages] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    setError("");
    setSuccess("");

    const selectedFiles = Array.from(event.target.files ?? []);

    if (selectedFiles.length > MAX_IMAGES) {
      setError(`You can upload a maximum of ${MAX_IMAGES} images.`);
      event.target.value = "";
      setImages([]);
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError("Only JPG, PNG and WebP images are allowed.");
        event.target.value = "";
        setImages([]);
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name} exceeds the 5 MB image limit.`);
        event.target.value = "";
        setImages([]);
        return;
      }
    }

    setImages(selectedFiles);
  }

  async function uploadImage(file: File): Promise<string> {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

    if (!cloudName || !uploadPreset) {
      throw new Error("Image upload configuration is missing.");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = await response.json();

    if (!response.ok || !result.secure_url) {
      throw new Error(
        result.error?.message || "Image upload failed. Please try again."
      );
    }

    return result.secure_url as string;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const name = String(formData.get("name") ?? "").trim();
    const category = String(formData.get("category") ?? "");
    const sku = String(formData.get("sku") ?? "").trim();
    const description = String(
      formData.get("description") ?? ""
    ).trim();

    const sellerPrice = Number(formData.get("sellerPrice"));
    const stock = Number(formData.get("stock"));
    const availability = String(
      formData.get("availability") ?? "available"
    );

    if (!name || name.length < 2) {
      setError("Product name must contain at least 2 characters.");
      return;
    }

    if (!categories.includes(category)) {
      setError("Please select a valid product category.");
      return;
    }

    if (description.length < 10) {
      setError("Description must contain at least 10 characters.");
      return;
    }

    if (!Number.isSafeInteger(sellerPrice) || sellerPrice <= 0) {
      setError("Enter a valid whole-number selling price.");
      return;
    }

    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError("Enter a valid stock quantity.");
      return;
    }

    if (!images.length) {
      setError("Please select at least one product image.");
      return;
    }

    if (!["available", "sold_out"].includes(availability)) {
      setError("Please select a valid availability option.");
      return;
    }

    try {
      setUploading(true);

      // Upload all selected images to Cloudinary.
      const uploadedImages = await Promise.all(
        images.map((image) => uploadImage(image))
      );

      // First image is the primary storefront image.
      const payload = {
        name,
        category,
        sku,
        description,
        image: uploadedImages[0],
        images: uploadedImages,
        seller_price: sellerPrice,
        stock,
        availability,
      };

      const response = await fetch("/api/seller/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to submit your product."
        );
      }

      setSuccess("Product submitted successfully for administrator review.");

      form.reset();
      setImages([]);

      router.refresh();
      router.push("/seller/products");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <SellerShell
      title="Add New Product"
      description="Submit a product for administrator review and approval."
    >
      <form onSubmit={handleSubmit} className="space-y-8">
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
              maxLength={150}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="category"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Category
                </label>

                <select
                  id="category"
                  name="category"
                  required
                  defaultValue=""
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
                >
                  <option value="" disabled>
                    Select category
                  </option>

                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <Field
                label="SKU / Product Code"
                name="sku"
                placeholder="Optional product code"
                maxLength={100}
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Product Description
              </label>

              <textarea
                id="description"
                name="description"
                rows={5}
                required
                minLength={10}
                maxLength={5000}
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
            Upload up to 10 clear product photos. The first image will be
            used as the primary product image.
          </p>

          <label
            htmlFor="images"
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center transition hover:border-[#c79a4a]"
          >
            <span className="text-sm font-medium text-gray-700">
              Click to select product images
            </span>

            <span className="mt-2 text-xs text-gray-400">
              JPG, PNG or WebP · Maximum 5 MB per image
            </span>

            <input
              id="images"
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              required
              onChange={handleImageChange}
              className="mt-5 max-w-full text-sm text-gray-500"
            />
          </label>

          {images.length > 0 && (
            <div className="mt-4 rounded-lg bg-gray-50 p-4">
              <p className="mb-2 text-sm font-medium text-gray-700">
                {images.length} image{images.length === 1 ? "" : "s"} selected
              </p>

              <ul className="space-y-1">
                {images.map((image, index) => (
                  <li
                    key={`${image.name}-${index}`}
                    className="truncate text-xs text-gray-500"
                  >
                    {index === 0 ? "Primary: " : ""}
                    {image.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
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
              placeholder="Enter price"
              required
              min="1"
              step="1"
            />

            <Field
              label="Available Quantity"
              name="stock"
              type="number"
              placeholder="0"
              required
              min="0"
              step="1"
            />
          </div>

          <div className="mt-5">
            <label
              htmlFor="availability"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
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
            review. It will not appear in the public storefront until
            approved and published.
          </p>

          {error && (
            <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {success && (
            <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4">
              <p className="text-sm text-green-700">{success}</p>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link
              href="/seller/products"
              className="rounded-lg border border-gray-200 px-6 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={uploading}
              className="rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#ad8138] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploading ? "Uploading & Submitting..." : "Submit for Review"}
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
  maxLength,
  min,
  step,
}: {
  label: string;
  name: string;
  placeholder: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
  min?: string;
  step?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-gray-700"
      >
        {label}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        maxLength={maxLength}
        min={min}
        step={step}
        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
      />
    </div>
  );
}
