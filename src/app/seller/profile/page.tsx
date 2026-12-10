
import SellerShell from "@/components/seller/seller-shell";

export default function SellerProfilePage() {
  return (
    <SellerShell
      title="My Profile"
      description="Manage your business information and seller contact details."
    >
      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-medium text-gray-900">
              Seller Account
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Your registered marketplace account.
            </p>
          </div>

          <span className="w-fit rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
            Account Active
          </span>
        </div>
      </div>

      <form className="space-y-8">

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-6 text-lg font-medium text-gray-900">
            Business Information
          </h2>

          <div className="space-y-5">
            <Field
              label="Business Name"
              name="businessName"
              placeholder="Enter business name"
            />

            <Field
              label="Business Email"
              name="businessEmail"
              type="email"
              placeholder="business@example.com"
            />

            <Field
              label="Business Phone"
              name="businessPhone"
              type="tel"
              placeholder="Enter phone number"
            />

            <div>
              <label htmlFor="businessAddress" className="mb-2 block text-sm font-medium text-gray-700">
                Business Address
              </label>

              <textarea
                id="businessAddress"
                name="businessAddress"
                rows={3}
                placeholder="Enter your business address"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-6 text-lg font-medium text-gray-900">
            Contact Person
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Contact Person Name"
              name="contactName"
              placeholder="Enter full name"
            />

            <Field
              label="Contact Email"
              name="contactEmail"
              type="email"
              placeholder="Enter contact email"
            />

            <Field
              label="Contact Phone"
              name="contactPhone"
              type="tel"
              placeholder="Enter contact phone"
            />
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 className="mb-4 text-lg font-medium text-gray-900">
            Account Security
          </h2>

          <p className="text-sm leading-6 text-gray-500">
            Your login email, password and account access will be managed
            through secure Supabase authentication.
          </p>

          <p className="mt-3 text-xs text-gray-400">
            Password change and email update functionality will be connected
            during authentication implementation.
          </p>
        </section>

        <div className="flex justify-end">
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg bg-[#c79a4a] px-6 py-3 text-sm font-medium text-white opacity-60"
          >
            Save Profile (Coming Soon)
          </button>
        </div>

      </form>
    </SellerShell>
  );
}

function Field({
  label,
  name,
  placeholder,
  type = "text",
}: {
  label: string;
  name: string;
  placeholder: string;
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
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#c79a4a]"
      />
    </div>
  );
}
