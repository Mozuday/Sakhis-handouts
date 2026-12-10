
"use client";

import { usePathname } from "next/navigation";
import AdminNavigation from "@/components/admin/admin-navigation";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#faf7f2]">
      <AdminNavigation />

      <main className="ml-64 min-h-screen min-w-0">
        {children}
      </main>
    </div>
  );
}
