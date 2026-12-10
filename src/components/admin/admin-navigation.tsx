
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/admin/logout-button";

const navigation = [
  { label: "Dashboard", href: "/admin" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Products", href: "/admin/products" },
  { label: "Sellers", href: "/admin/sellers" },
];

export default function AdminNavigation() {
  const pathname = usePathname();

  return (
    <div className="mx-auto mb-10 w-full max-w-7xl">
      <header className="rounded-2xl border border-[#e9e4da] bg-white shadow-sm">
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand */}
          <Link href="/admin" className="flex w-fit items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#c79a4a] text-lg font-semibold text-white">
              S
            </div>

            <div>
              <p className="text-base font-semibold tracking-tight text-gray-900">
                Sakhi's Handouts
              </p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-gray-400">
                Administration
              </p>
            </div>
          </Link>

          {/* Navigation */}
          <nav
            aria-label="Admin navigation"
            className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1 sm:pb-0"
          >
            {navigation.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#f6eddd] text-[#936b2d]"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Account action */}
          <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4 lg:border-0 lg:pt-0">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-gray-700">
                Admin Account
              </p>
              <p className="text-[11px] text-gray-400">
                Manage your marketplace
              </p>
            </div>

            <LogoutButton />
          </div>
        </div>
      </header>
    </div>
  );
}
