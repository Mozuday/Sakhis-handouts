
import ProductList from "@/components/admin/product-list";
import SellerSubmissions from "@/components/admin/seller-submissions";

export default function AdminProductsPage() {
  return (
    <main className="min-h-screen bg-[#faf7f2] px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12">
          <p className="text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
            Products
          </p>

          <h1 className="text-5xl font-medium text-[#1f1a17]">
            Product Management
          </h1>

          <p className="mt-4 text-base text-black/50">
            View marketplace products and manage seller submissions.
          </p>
        </div>

        <ProductList />

        <SellerSubmissions />
      </div>
    </main>
  );
}
