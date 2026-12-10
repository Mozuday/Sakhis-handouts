
import Link from "next/link";
import AdminNavigation from "@/components/admin/admin-navigation";
import AddSellerForm from "@/components/admin/add-seller-form";

export default function NewSellerPage() {
  return (
    <main className="min-h-screen bg-[#faf9f6] px-6 py-16">
      <AdminNavigation />

      <div className="mx-auto max-w-3xl">
        <Link
          href="/admin/sellers"
          className="text-sm text-gray-500 hover:text-gray-900"
        >
          ← Back to Sellers
        </Link>

        <div className="mb-10 mt-8">
          <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
            Administration
          </p>

          <h1 className="text-4xl font-medium text-gray-900">
            Add New Seller
          </h1>

          <p className="mt-3 text-gray-500">
            Create a seller profile and send a secure account invitation.
          </p>
        </div>

        <AddSellerForm />
      </div>
    </main>
  );
}
