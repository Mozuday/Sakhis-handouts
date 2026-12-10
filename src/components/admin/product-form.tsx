
"use client";

import { useState } from "react";
import { createSlug } from "@/lib/slug";

const categories = [
  "Photo Frames",
  "Parents Gifts",
  "Couple Gifts",
  "Birthday Gifts",
  "Gift Hampers",
  "Mini Album",
  "Custom Gifts",
];

export default function ProductForm() {
  const [form, setForm] = useState({
    name: "",
    price: "",
    discount: "",
    category: "",
    image: "",
    description: "",
  });

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function uploadImage(file: File) {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;

    if (!cloudName || !uploadPreset) {
      alert("Image upload configuration is missing.");
      return "";
    }

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return "";
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be smaller than 5 MB.");
      return "";
    }

    try {
      setUploading(true);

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

      const data = await response.json();

      if (!response.ok || !data.secure_url) {
        throw new Error("Cloudinary upload failed.");
      }

      return data.secure_url as string;
    } catch (error) {
      console.error("Image upload error:", error);
      alert("Image upload failed. Please try again.");
      return "";
    } finally {
      setUploading(false);
    }
  }

  async function handleImage(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    const url = await uploadImage(file);

    if (url) {
      setForm((previous) => ({
        ...previous,
        image: url,
      }));
    }

    // Allow selecting the same file again.
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitting || uploading) return;

    if (!form.image) {
      alert("Please upload an image.");
      return;
    }

    const price = Number(form.price);
    const discountPrice = Number(form.discount || 0);

    if (!Number.isSafeInteger(price) || price <= 0) {
      alert("Please enter a valid product price.");
      return;
    }

    if (
      !Number.isSafeInteger(discountPrice) ||
      discountPrice < 0 ||
      (discountPrice > 0 && discountPrice >= price)
    ) {
      alert("Discounted price must be lower than the original price.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          price,
          discount_price: discountPrice,
          category: form.category,
          image: form.image,
          description: form.description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to add product.");
      }

      alert("Product Added 🎉");

      setForm({
        name: "",
        price: "",
        discount: "",
        category: "",
        image: "",
        description: "",
      });

      window.dispatchEvent(new Event("admin-products-updated"));
    } catch (error) {
      console.error("Product creation error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Failed adding product."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-[32px] border border-[#e8dfd2] bg-white p-8">
      <h2 className="mb-6 text-2xl font-medium">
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
          className="w-full rounded-2xl border p-4"
        />

        <input
          required
          type="number"
          min="1"
          step="1"
          name="price"
          value={form.price}
          onChange={handleChange}
          placeholder="Price"
          className="w-full rounded-2xl border p-4"
        />

        <input
          type="number"
          min="0"
          step="1"
          name="discount"
          value={form.discount}
          onChange={handleChange}
          placeholder="Discounted Price"
          className="w-full rounded-2xl border p-4"
        />

        <select
          required
          name="category"
          value={form.category}
          onChange={handleChange}
          className="w-full rounded-2xl border p-4"
        >
          <option value="">Select Category</option>

          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <label className="block cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center">
          {uploading
            ? "Uploading image..."
            : form.image
              ? "Image Uploaded ✅"
              : "Upload Product Image"}

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImage}
            disabled={uploading || submitting}
            className="hidden"
          />
        </label>

        <textarea
          required
          name="description"
          value={form.description}
          onChange={handleChange}
          rows={5}
          maxLength={5000}
          placeholder="Description"
          className="w-full rounded-2xl border p-4"
        />

        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full rounded-full bg-[#2a1a12] py-4 text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading
            ? "Uploading image..."
            : submitting
              ? "Adding product..."
              : "Add Product"}
        </button>
      </form>
    </div>
  );
}
