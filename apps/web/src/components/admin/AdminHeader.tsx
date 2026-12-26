"use client";

import Link from "next/link";
import { Film, Menu } from "lucide-react";

interface AdminHeaderProps {
  onMenuClick: () => void;
}

export default function AdminHeader({ onMenuClick }: AdminHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/[0.07] bg-[#08090d]/90 px-5 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onMenuClick}
          className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/5 lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div>
          <p className="text-sm font-semibold text-white">Admin Workspace</p>
          <p className="text-xs text-gray-500">CINPLEX Management System</p>
        </div>
      </div>

      <Link
        href="/"
        className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:border-red-500/40 hover:text-white sm:px-4 sm:text-sm"
      >
        <Film size={15} />
        <span>View Website</span>
      </Link>
    </header>
  );
}
