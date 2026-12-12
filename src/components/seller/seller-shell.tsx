
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const navigation = [
  {
    label: "Dashboard",
    href: "/seller/dashboard",
    icon: "dashboard",
  },
  {
    label: "My Products",
    href: "/seller/products",
    icon: "products",
  },
  {
    label: "Add Product",
    href: "/seller/products/new",
    icon: "add",
  },
  {
    label: "My Profile",
    href: "/seller/profile",
    icon: "profile",
  },
] as const;

type NavigationIconName =
  (typeof navigation)[number]["icon"];

function NavigationIcon({
  name,
}: {
  name: NavigationIconName;
}) {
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

    case "products":
      return (
        <svg {...common}>
          <path d="m12 2 9 5-9 5-9-5 9-5Z" />
          <path d="m3 7 9 5 9-5M3 7v10l9 5 9-5V7M12 12v10" />
        </svg>
      );

    case "add":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );

    case "profile":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21a7 7 0 0 1 14 0" />
        </svg>
      );
  }
}

export default function SellerShell({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description?: string;
}) {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#faf7f2]">
      {/* Sidebar */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close seller navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        aria-label="Seller sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col overflow-y-auto border-r border-[#e9e4da] bg-white transition-all duration-300 lg:translate-x-0 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div
          className={`flex min-h-[88px] shrink-0 items-center border-b border-gray-100 ${
            collapsed
              ? "justify-center px-3 lg:px-2"
              : "justify-between px-5"
          }`}
        >
          <Link
            href="/seller/dashboard"
            onClick={() => setMobileOpen(false)}
            title="Sakhi's Handouts Seller Dashboard"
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
                Seller Workspace
              </p>
            </div>
          </Link>

          {/* Desktop collapse */}
          <button
            type="button"
            onClick={() => setCollapsed((current) => !current)}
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

          {/* Mobile close */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close seller navigation"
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
          aria-label="Seller navigation"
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
              item.href === "/seller/dashboard"
                ? pathname === "/seller/dashboard" ||
                  pathname === "/seller"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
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

        {/* Seller account */}
        <div
          className={`mt-auto shrink-0 border-t border-gray-100 bg-white py-5 ${
            collapsed ? "px-3 lg:px-2" : "px-5"
          }`}
        >
          <div className={collapsed ? "lg:hidden" : ""}>
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700">
                Seller Account
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Manage your marketplace products
              </p>
            </div>

            <Link
              href="/seller/login"
              className="flex w-full items-center justify-center rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Sign out
            </Link>
          </div>

          {collapsed && (
            <div className="hidden lg:flex lg:justify-center">
              <Link
                href="/seller/login"
                title="Sign out"
                aria-label="Sign out"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M10 17l5-5-5-5M15 12H3" />
                  <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
                </svg>
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-[#e8dfd2] bg-[#faf7f2] px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open seller navigation"
          aria-expanded={mobileOpen}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 transition hover:bg-[#f0ebe4]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-6 w-6"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="Sakhi's Handouts"
            width={40}
            height={40}
            priority
            className="h-10 w-10 object-contain"
          />

          <div>
            <p className="text-sm font-semibold text-[#2a1a12]">
              Sakhi&apos;s Handouts
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-gray-400">
              Seller Workspace
            </p>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main
        className={`min-h-screen min-w-0 transition-[margin] duration-300 ${
          collapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        <div className="px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div className="mb-8">
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.3em] text-[#c79a4a]">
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
        </div>
      </main>
    </div>
  );
}
