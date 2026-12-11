
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/admin/logout-button";
import Image from "next/image";

type AdminNavigationProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
};

const navigation = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  { label: "Orders", href: "/admin/orders", icon: "orders" },
  { label: "Products", href: "/admin/products", icon: "products" },
  { label: "Sellers", href: "/admin/sellers", icon: "sellers" },
] as const;

function NavigationIcon({ name }: { name: (typeof navigation)[number]["icon"] }) {
  const common = {
    className: "h-5 w-5 shrink-0",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );

    case "orders":
      return (
        <svg {...common}>
          <path d="M8 4h8M8 2h8v4H8z" />
          <rect x="4" y="4" width="16" height="18" rx="2" />
          <path d="M8 11h8M8 15h8M8 18h5" />
        </svg>
      );

    case "products":
      return (
        <svg {...common}>
          <path d="m12 2 9 5-9 5-9-5 9-5Z" />
          <path d="m3 7 9 5 9-5M3 7v10l9 5 9-5V7M12 12v10" />
        </svg>
      );

    case "sellers":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
  }
}

export default function AdminNavigation({
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onCloseMobile,
}: AdminNavigationProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        aria-label="Admin sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col overflow-y-auto border-r border-[#e9e4da] bg-white transition-all duration-300 lg:translate-x-0 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div
          className={`flex min-h-[88px] shrink-0 items-center border-b border-gray-100 ${
            collapsed ? "justify-center px-3 lg:px-2" : "justify-between px-5"
          }`}
        >
          <Link
            href="/admin"
            onClick={onCloseMobile}
            title="Sakhi's Handouts dashboard"
            className="flex min-w-0 items-center gap-3"
          >
            <Image
  src="/logo.png"
  alt="Sakhi's Handouts"
  width={44}
  height={44}
  priority
  className="h-11 w-11 shrink-0 object-contain"
            />

            <div className={collapsed ? "lg:hidden" : ""}>
              <p className="whitespace-nowrap text-base font-semibold tracking-tight text-gray-900">
                Sakhi&apos;s Handouts
              </p>
              <p className="mt-0.5 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.16em] text-gray-400">
                Administration
              </p>
            </div>
          </Link>

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 lg:flex"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`h-4 w-4 transition-transform ${
                collapsed ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m14 18-6-6 6-6"
              />
            </svg>
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close admin navigation"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 lg:hidden"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m18 6-12 12M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Admin navigation"
          className={`flex-1 space-y-2 py-5 ${
            collapsed ? "px-3 lg:px-2" : "px-4"
          }`}
        >
          <p
            className={`mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-400 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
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
                onClick={onCloseMobile}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl py-3 text-sm font-medium transition-colors ${
                  collapsed
                    ? "justify-start px-3 lg:justify-center lg:px-0"
                    : "px-4"
                } ${
                  isActive
                    ? "bg-[#f6eddd] text-[#936b2d]"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                <NavigationIcon name={item.icon} />
                <span className={collapsed ? "lg:hidden" : ""}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Account and Logout */}
        <div
          className={`mt-auto shrink-0 border-t border-gray-100 bg-white py-5 ${
            collapsed ? "px-3 lg:px-2" : "px-5"
          }`}
        >
          <div className={collapsed ? "lg:hidden" : ""}>
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700">
                Admin Account
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Manage your marketplace
              </p>
            </div>
          </div>

          <div className={collapsed ? "lg:hidden" : ""}>
            <LogoutButton />
          </div>

          {collapsed && (
            <div className="hidden lg:flex lg:justify-center">
              <LogoutButton compact />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
