
import Link from "next/link";
import type { ReactNode } from "react";

const navigation = [
  { label: "Dashboard", href: "/seller/dashboard" },
  { label: "My Products", href: "/seller/products" },
  { label: "Add Product", href: "/seller/products/new" },
  { label: "My Profile", href: "/seller/profile" },
];

export default function SellerShell({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <main className="min-h-screen bg-[#faf9f6]">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center">
          <Link href="/seller/dashboard">
            <p className="text-xl font-semibold tracking-wide text-gray-900">
              Sakhi's Handouts
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#c79a4a]">
              Seller Workspace
            </p>
          </Link>

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              Seller Account
            </span>
            <Link
              href="/seller/login"
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 lg:grid-cols-[230px_1fr]">
        <aside>
          <nav className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-lg px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-white hover:text-[#a77b31]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>

        <section className="min-w-0">
          <div className="mb-8">
            <p className="mb-2 text-xs uppercase tracking-[0.3em] text-[#c79a4a]">
              Seller Portal
            </p>
            <h1 className="text-3xl font-medium text-gray-900 sm:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-3 text-sm leading-6 text-gray-500">
                {description}
              </p>
            )}
          </div>

          {children}
        </section>
      </div>
    </main>
  );
}
