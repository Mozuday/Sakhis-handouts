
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
    <aside className="fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col overflow-y-auto border-r border-[#e9e4da] bg-white">
      {/* Brand */}
      <div className="shrink-0 border-b border-gray-100 p-6">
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
      </div>

      {/* Navigation */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-2 p-4"
      >
        <p className="mb-4 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-400">
          Main Menu
        </p>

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
              className={`flex items-center rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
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

      {/* Account and Logout */}
      <div className="mt-auto shrink-0 border-t border-gray-100 bg-white p-5">
        <div className="mb-4">
          <p className="text-sm font-medium text-gray-700">
            Admin Account
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Manage your marketplace
          </p>
        </div>

        <LogoutButton />
      </div>
    </aside>
  );
}
