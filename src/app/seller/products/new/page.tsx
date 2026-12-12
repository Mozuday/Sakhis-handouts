
"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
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

export default function NewSellerProductPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    sellerPrice: "",
    stock: "",
    category: "",
    description: "",
    availability: "available",
    sku: "",
  });

  const [image, setImage] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    setError("");

    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);

    // Allow selecting the same file again.
    event.target.value = "";
  }

  async function uploadImage(file: File): Promise<string> {
    const cloudName =
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

    const uploadPreset =
      process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

    if (!cloudName || !uploadPreset) {
      throw new Error(
        "Image upload configuration is missing."
      );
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
        result.error?.message ||
          "Image upload failed. Please try again."
      );
    }

    return result.secure_url as string;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (uploading || submitting) return;

    const name = form.name.trim();
    const description = form.description.trim();
    const sellerPrice = Number(form.sellerPrice);
    const stock = Number(form.stock);

    if (name.length < 2 || name.length > 150) {
      setError("Product name must contain 2–150 characters.");
      return;
    }

    if (!categories.includes(form.category)) {
      setError("Please select a valid category.");
      return;
    }

    if (form.sku.trim().length > 100) {
      setError("SKU cannot exceed 100 characters.");
      return;
    }

    if (
      description.length < 10 ||
      description.length > 5000
    ) {
      setError("Description must contain 10–5000 characters.");
      return;
    }

    if (
      !Number.isSafeInteger(sellerPrice) ||
      sellerPrice <= 0 ||
      sellerPrice > 10000000
    ) {
      setError("Please enter a valid whole-number price.");
      return;
    }

    if (
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 1000000
    ) {
      setError("Please enter a valid stock quantity.");
      return;
    }

    if (!image) {
      setError("Please upload a product image.");
      return;
    }

    if (
      !["available", "sold_out"].includes(
        form.availability
      )
    ) {
      setError("Please select a valid availability.");
      return;
    }

    try {
      setUploading(true);

      const imageUrl = await uploadImage(image);

      setUploading(false);
      setSubmitting(true);

      const response = await fetch("/api/seller/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          category: form.category,
          sku: form.sku.trim(),
          description,
          image: imageUrl,
          images: [imageUrl],
          seller_price: sellerPrice,
          stock,
          availability: form.availability,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to submit product."
        );
      }

      router.push("/seller/products");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  }

  const busy = uploading || submitting;

  return (
    <SellerShell
      title="Product Management"
      description="Add a product and submit it for administrator approval."
    >
      <div className="rounded-[32px] border border-[#e8dfd2] bg-white p-6 sm:p-8">
        <h2 className="mb-6 text-2xl font-medium text-[#2a1a12]">
          Add Product
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            required
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Product Name"
            maxLength={150}
            disabled={busy}
            className="w-full rounded-2xl border border-gray-300 p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          />

          <input
            required
            type="number"
            min="1"
            max="10000000"
            step="1"
            name="sellerPrice"
            value={form.sellerPrice}
            onChange={handleChange}
            placeholder="Your Selling Price (₹)"
            disabled={busy}
            className="w-full rounded-2xl border border-gray-300 p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          />

          <input
            required
            type="number"
            min="0"
            max="1000000"
            step="1"
            name="stock"
            value={form.stock}
            onChange={handleChange}
            placeholder="Available Quantity"
            disabled={busy}
            className="w-full rounded-2xl border border-gray-300 p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          />

          <select
            required
            name="category"
            value={form.category}
            onChange={handleChange}
            disabled={busy}
            className="w-full rounded-2xl border border-gray-300 bg-white p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          >
            <option value="">Select Category</option>

            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <input
            name="sku"
            value={form.sku}
            onChange={handleChange}
            placeholder="SKU / Product Code (Optional)"
            maxLength={100}
            disabled={busy}
            className="w-full rounded-2xl border border-gray-300 p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          />

          <select
            name="availability"
            value={form.availability}
            onChange={handleChange}
            disabled={busy}
            className="w-full rounded-2xl border border-gray-300 bg-white p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          >
            <option value="available">Available</option>
            <option value="sold_out">Sold Out</option>
          </select>

          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-gray-400 p-6 text-center transition hover:border-[#c79a4a] hover:bg-[#faf7f2]">
            <span className="text-base text-gray-700">
              {uploading
                ? "Uploading image..."
                : image
                  ? `Image Selected: ${image.name}`
                  : "Upload Product Image"}
            </span>

            <span className="mt-2 block text-xs text-gray-400">
              JPG, PNG or WebP · Maximum 5 MB
            </span>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImage}
              disabled={busy}
              className="hidden"
            />
          </label>

          <textarea
            required
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={5}
            minLength={10}
            maxLength={5000}
            placeholder="Description"
            disabled={busy}
            className="w-full resize-y rounded-2xl border border-gray-300 p-4 text-base outline-none transition focus:border-[#c79a4a] disabled:bg-gray-50"
          />

          <p className="rounded-2xl bg-[#faf7f2] p-4 text-sm leading-6 text-gray-600">
            Your product will be reviewed by the administrator.
            The final selling price will be decided before it
            appears in the public store.
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-[#2a1a12] py-4 text-base font-medium text-white transition hover:bg-[#493124] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading
              ? "Uploading image..."
              : submitting
                ? "Submitting product..."
                : "Submit Product"}
          </button>
        </form>
      </div>
    </SellerShell>
  );
}
