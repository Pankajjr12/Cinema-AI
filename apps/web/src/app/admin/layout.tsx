"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { clearAuth, getAccessToken, getCurrentUser } from "@/lib/auth";

import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminName, setAdminName] = useState("Administrator");

  useEffect(() => {
    const token = getAccessToken();
    const user = getCurrentUser();

    if (!token || !user) {
      router.replace("/login?redirect=/admin");
      return;
    }

    if (user.role !== "admin") {
      router.replace("/");
      return;
    }

    setAdminName(user.name || "Administrator");
    setAuthorized(true);
    setChecking(false);
  }, [router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function handleLogout() {
    clearAuth();
    router.replace("/login");
  }

  if (checking || !authorized) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08090d] text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-red-500" />
          <p className="text-sm text-gray-400">
            Verifying administrator access...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#08090d] text-white">
      <AdminSidebar
        adminName={adminName}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      <div className="min-h-screen lg:pl-72">
        <AdminHeader onMenuClick={() => setMobileOpen(true)} />

        <main className="mx-auto w-full max-w-[1600px] p-5 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
