
import Link from "next/link";
import { notFound } from "next/navigation";

import AdminNavigation from "@/components/admin/admin-navigation";
import SellerStatusActions from "@/components/admin/seller-status-actions";
import { requireAdmin } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

type SellerDetailsPageProps = {
  params: Promise<{ id: string }>;
};

function formatDate(value: string | null) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="border-b border-gray-100 py-4 last:border-b-0">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 break-words font-medium text-gray-900">
        {value}
      </p>
    </div>
  );
}

export default async function SellerDetailsPage({
  params,
}: SellerDetailsPageProps) {
  // Verify admin access on the server.
  const auth = await requireAdmin();

  if (!auth.authorized) {
    notFound();
  }

  const { id } = await params;
  const sellerId = Number(id);

  // Only accept valid positive numeric seller IDs.
  if (!Number.isSafeInteger(sellerId) || sellerId <= 0) {
    notFound();
  }

  const supabase = createAdminClient();

  const { data: seller, error: sellerError } = await supabase
    .from("sellers")
    .select(
      `
        id,
        user_id,
        business_name,
        contact_name,
        email,
        phone,
        address,
        status,
        is_platform,
        must_change_password,
        invited_at,
        activated_at,
        created_at
      `
    )
    .eq("id", sellerId)
    .maybeSingle();

  if (sellerError) {
    console.error("Admin seller details error:", sellerError);
    throw new Error("Unable to load seller details.");
  }

  if (!seller) {
    notFound();
  }

  // Get the actual number of products assigned to this seller.
  const { count: productCount, error: productCountError } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", seller.id);

  if (productCountError) {
    console.error(
      "Admin seller product count error:",
      productCountError
    );
    throw new Error("Unable to load seller product information.");
  }

  const statusStyles: Record<string, string> = {
    active: "bg-green-100 text-green-700",
    pending: "bg-yellow-100 text-yellow-700",
    suspended: "bg-red-100 text-red-700",
  };

  const statusLabel =
    seller.status.charAt(0).toUpperCase() + seller.status.slice(1);

  return (
    <>
      <AdminNavigation />

      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-6">
            <Link
              href="/admin/sellers"
              className="text-sm font-medium text-gray-500 transition hover:text-gray-900"
            >
              ← Back to Sellers
            </Link>

            <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Seller ID: #{seller.id}
                </p>

                <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
                  {seller.business_name}
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                  Seller account details and activity
                </p>
              </div>

              <span
                className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-sm font-semibold ${
                  statusStyles[seller.status] ??
                  "bg-gray-100 text-gray-700"
                }`}
              >
                {statusLabel}
              </span>
            </div>
          </div>

          {/* Summary */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Total Products</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {productCount ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Account Type</p>
              <p className="mt-2 text-xl font-bold text-gray-900">
                {seller.is_platform
                  ? "Platform Seller"
                  : "Registered Seller"}
              </p>
            </div>
          </div>

          {/* Business information */}
          <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="border-b border-gray-100 pb-4 text-lg font-bold text-gray-900">
              Business Information
            </h2>

            <DetailItem
              label="Business Name"
              value={seller.business_name}
            />

            <DetailItem
              label="Contact Person"
              value={seller.contact_name || "Not provided"}
            />

            <DetailItem
              label="Email Address"
              value={seller.email}
            />

            <DetailItem
              label="Phone Number"
              value={seller.phone || "Not provided"}
            />

            <DetailItem
              label="Business Address"
              value={seller.address || "Not provided"}
            />
          </section>

          {/* Account information */}
          <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="border-b border-gray-100 pb-4 text-lg font-bold text-gray-900">
              Account Information
            </h2>

            <DetailItem
              label="Seller ID"
              value={String(seller.id)}
            />

            <DetailItem
              label="Authentication User ID"
              value={seller.user_id || "No linked login account"}
            />

            <DetailItem
              label="Account Status"
              value={statusLabel}
            />

            <DetailItem
              label="Password Change Required"
              value={
                seller.must_change_password
                  ? "Yes — seller must change the initial password"
                  : "No"
              }
            />

            <DetailItem
              label="Platform Account"
              value={seller.is_platform ? "Yes" : "No"}
            />

            <DetailItem
              label="Created At"
              value={formatDate(seller.created_at)}
            />

            <DetailItem
              label="Invited At"
              value={formatDate(seller.invited_at)}
            />

            <DetailItem
              label="Activated At"
              value={formatDate(seller.activated_at)}
            />
          </section>

          {/* Actions */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-gray-900">
              Seller Management
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              View and manage products associated with this seller.
            </p>

            <SellerStatusActions
              sellerId={seller.id}
              status={seller.status as "pending" | "active" | "suspended"}
            />

            <div className="mt-6 border-t border-gray-100 pt-5">
              <Link
                href="/admin/products"
                className="inline-flex items-center justify-center rounded-lg bg-[#c79a4a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#b48738]"
              >
                Manage Products
              </Link>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
