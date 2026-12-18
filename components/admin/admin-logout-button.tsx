"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setError(null);
    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/admin/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout admin gagal.");
      }

      router.replace("/admin/login");
      router.refresh();
    } catch {
      setError("Logout belum berhasil. Silakan coba lagi.");
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {error && (
        <p className="text-xs text-[#9c3d32]" role="alert">
          {error}
        </p>
      )}
      <button
        className="inline-flex h-10 items-center justify-center rounded-full border border-[#e5e1d8] px-4 text-xs font-semibold text-[#59635f] transition hover:border-[#c7a86a] hover:text-[#17252d] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isLoggingOut}
        onClick={logout}
        type="button"
      >
        {isLoggingOut ? "Keluar..." : "Keluar"}
      </button>
    </div>
  );
}
