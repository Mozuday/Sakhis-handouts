
import ProductForm from "@/components/admin/product-form";

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-[#faf7f2] px-6 py-12 lg:py-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="mb-3 text-sm uppercase tracking-[0.3em] text-[#c79a4a]">
            Administration
          </p>

          <h1 className="text-4xl font-medium text-[#1f1a17] sm:text-5xl">
            Dashboard
          </h1>

          <p className="mt-4 max-w-2xl text-base text-black/50">
            Manage your platform operations and add products to Sakhi's Handouts.
          </p>
        </div>

        <section>
          <div className="mb-6">
            <h2 className="text-2xl font-medium text-[#1f1a17]">
              Add Platform Product
            </h2>

            <p className="mt-2 text-sm text-black/50">
              Products added here will be owned by Sakhi's Handouts.
            </p>
          </div>

          <ProductForm />
        </section>
      </div>
    </main>
  );
}
