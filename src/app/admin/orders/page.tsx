
import OrderList from "@/components/admin/order-list";

export default function AdminOrdersPage() {
  return (
    <section className="min-h-screen bg-[#faf7f2] px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 sm:mb-12">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.3em] text-[#c79a4a]">
            Administration
          </p>

          <h1 className="text-3xl font-medium tracking-tight text-[#2a1a12] sm:text-4xl lg:text-5xl">
            Order Management
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500 sm:text-base">
            Monitor customer orders, payments and fulfilment from one place.
          </p>
        </div>

        <OrderList />
      </div>
    </section>
  );
}
