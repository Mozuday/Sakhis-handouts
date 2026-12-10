
"use client";

import Link from "next/link";
import { useState } from "react";

type SellerForm = {
  business_name: string;
  contact_name: string;
  email: string;
  phone: string;
  address: string;
  password: string;
  confirm_password: string;
};

type CreatedSeller = {
  id: number;
  business_name: string;
  email: string;
  status: string;
};

export default function AddSellerForm() {
  const [form, setForm] = useState<SellerForm>({
    business_name: "",
    contact_name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdSeller, setCreatedSeller] =
    useState<CreatedSeller | null>(null);

  function updateField(field: keyof SellerForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (form.password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    if (form.password.length > 128) {
      setError("Password cannot exceed 128 characters.");
      return;
    }

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/sellers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(result.message || "Unable to create seller.");
        return;
      }

      setCreatedSeller({
        id: result.seller.id,
        business_name: result.seller.business_name,
        email: result.seller.email,
        status: result.seller.status,
      });

      // Clear credentials from component state after successful creation.
      setForm((previous) => ({
        ...previous,
        password: "",
        confirm_password: "",
      }));
    } catch (error) {
      console.error("Seller creation request failed:", error);
      setError("Unable to contact the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (createdSeller) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.25em] text-[#c79a4a]">
            Seller Account Created
          </p>

          <h2 className="mt-3 text-2xl font-medium text-gray-900">
            {createdSeller.business_name}
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            {createdSeller.email}
          </p>

          <p className="mt-4 text-sm text-gray-600">
            Seller ID: {createdSeller.id}
          </p>

          <p className="mt-2 text-sm text-gray-600">
            Account status:{" "}
            <strong className="text-amber-700">Pending</strong>
          </p>
        </div>

        <div
          role="status"
          className="rounded-lg bg-green-50 p-4 text-sm leading-6 text-green-800"
        >
          Seller account created successfully. The seller must change their
          initial password after their first login. You must activate the
          account before they can access the seller dashboard.
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-100 pt-6">
          <Link
            href="/admin/sellers"
            className="rounded-lg border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            View Sellers
          </Link>

          <button
            type="button"
            onClick={() => {
              setCreatedSeller(null);
              setForm({
                business_name: "",
                contact_name: "",
                email: "",
                phone: "",
                address: "",
                password: "",
                confirm_password: "",
              });
            }}
            className="rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-medium text-white hover:bg-[#b88a3d]"
          >
            Add Another Seller
          </button>
        </div>

        <p className="mt-5 text-xs leading-5 text-gray-500">
          Share the login URL, registered email and initial password privately
          with the seller. Never send the password through email.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
    >
      <section>
        <h2 className="mb-5 text-lg font-medium text-gray-900">
          Business Information
        </h2>

        <div className="space-y-5">
          <Field
            label="Business Name"
            name="business_name"
            placeholder="Enter business name"
            value={form.business_name}
            onChange={(value) => updateField("business_name", value)}
            required
          />

          <Field
            label="Contact Person"
            name="contact_name"
            placeholder="Enter contact person's name"
            value={form.contact_name}
            onChange={(value) => updateField("contact_name", value)}
            required
          />

          <Field
            label="Email Address"
            name="email"
            type="email"
            placeholder="seller@example.com"
            value={form.email}
            onChange={(value) => updateField("email", value)}
            required
          />

          <Field
            label="Phone Number"
            name="phone"
            placeholder="Enter phone number"
            value={form.phone}
            onChange={(value) => updateField("phone", value)}
          />

          <div>
            <label
              htmlFor="address"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Business Address
            </label>

            <textarea
              id="address"
              name="address"
              rows={3}
              maxLength={500}
              value={form.address}
              onChange={(event) =>
                updateField("address", event.target.value)
              }
              placeholder="Enter business address"
              className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
            />
          </div>
        </div>
      </section>

      <section className="border-t border-gray-100 pt-6">
        <h2 className="mb-3 text-lg font-medium text-gray-900">
          Account Settings
        </h2>

        <p className="mb-5 text-sm leading-6 text-gray-500">
          Create an initial password for this seller. The seller will be
          required to change it after their first successful login.
        </p>

        <div className="space-y-5">
          <PasswordField
            label="Initial Password"
            name="password"
            value={form.password}
            onChange={(value) => updateField("password", value)}
            visible={showPassword}
            onToggleVisibility={() => setShowPassword((previous) => !previous)}
            placeholder="Enter initial password"
          />

          <PasswordField
            label="Confirm Initial Password"
            name="confirm_password"
            value={form.confirm_password}
            onChange={(value) => updateField("confirm_password", value)}
            visible={showConfirmPassword}
            onToggleVisibility={() =>
              setShowConfirmPassword((previous) => !previous)
            }
            placeholder="Confirm initial password"
          />

          <p className="text-xs leading-5 text-gray-500">
            Minimum 12 characters, maximum 128 characters. Use a unique,
            strong temporary password.
          </p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-6 sm:flex-row sm:justify-end">
        <Link
          href="/admin/sellers"
          className="rounded-lg border border-gray-200 px-6 py-3 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white hover:bg-[#b88a3d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating Seller..." : "Create Seller Account"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  placeholder,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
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
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        maxLength={type === "email" ? 254 : 150}
        autoComplete={type === "email" ? "email" : "off"}
        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#c79a4a]"
      />
    </div>
  );
}

function PasswordField({
  label,
  name,
  value,
  onChange,
  visible,
  onToggleVisibility,
  placeholder,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisibility: () => void;
  placeholder: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-gray-700"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required
          minLength={12}
          maxLength={128}
          autoComplete="new-password"
          className="w-full rounded-lg border border-gray-200 px-4 py-3 pr-20 text-sm outline-none transition focus:border-[#c79a4a]"
        />

        <button
          type="button"
          onClick={onToggleVisibility}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#b88a3d] hover:underline"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}
