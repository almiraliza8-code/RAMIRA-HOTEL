"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type NavigationRole =
  | "admin"
  | "manager"
  | "petugas"
  | "customer"
  | "guest"
  | "unavailable";

type MenuItem = {
  label: string;
  href: string;
};

const homeItem: MenuItem = { label: "Halaman Utama", href: "/" };
const roomsItem: MenuItem = {
  label: "Jelajahi kamar",
  href: "/rooms",
};
const customerBookingItem: MenuItem = {
  label: "Booking Saya",
  href: "/bookings",
};
const adminBookingItem: MenuItem = {
  label: "Booking dan pembeli",
  href: "/admin/bookings",
};
const paymentItem: MenuItem = {
  label: "Pembayaran",
  href: "/admin/payments",
};
const petugasPaymentsItem: MenuItem = {
  label: "Verifikasi pembayaran",
  href: "/petugas/payments",
};
const managerItem: MenuItem = {
  label: "Dashboard Manager",
  href: "/manager",
};
const petugasItem: MenuItem = {
  label: "Dashboard Petugas",
  href: "/petugas",
};

function getMenuItems(role: NavigationRole): MenuItem[] {
  switch (role) {
    case "admin":
      return [homeItem, adminBookingItem, paymentItem, managerItem, petugasItem];
    case "manager":
      return [homeItem, managerItem];
    case "petugas":
      return [homeItem, petugasItem, petugasPaymentsItem];
    case "customer":
    case "guest":
    case "unavailable":
      return [homeItem, roomsItem, customerBookingItem];
  }
}

const roleLabels: Record<NavigationRole, string> = {
  admin: "ADMIN",
  manager: "MANAGER",
  petugas: "PETUGAS",
  customer: "GUEST / TAMU",
  guest: "GUEST / PENGUNJUNG",
  unavailable: "AKSES TIDAK TERSEDIA",
};

export default function HomeQuickMenuClient({
  role,
}: {
  role: NavigationRole;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuItems = getMenuItems(role);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-controls={isOpen ? "home-quick-menu" : undefined}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-[#17252d]/25 text-white transition hover:bg-[#17252d]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2c992] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17252d]"
        onClick={() => setIsOpen((open) => !open)}
        ref={triggerRef}
        type="button"
      >
        <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
          <path
            d="M4 7h16M4 12h16M4 17h16"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
          />
        </svg>
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-12 z-50 w-72 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-[#e9e5db] bg-white p-2 text-[#17252d] shadow-[0_20px_60px_rgba(16,25,31,0.24)]"
          id="home-quick-menu"
        >
          <div className="border-b border-[#e9e5db] px-3 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9b783e]">
              Navigasi RAMIRA
            </p>
            <p className="mt-1 text-xs text-[#747b77]">
              Masuk sebagai {roleLabels[role]}
            </p>
          </div>

          <nav aria-label="Menu cepat" className="grid gap-1 py-2">
            {menuItems.map((item) => (
              <Link
                className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-[#f1efe9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b18d50]"
                href={item.href}
                key={item.href}
                onClick={() => setIsOpen(false)}
              >
                <span>{item.label}</span>
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#9b783e]"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M5 12h14m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                  />
                </svg>
              </Link>
            ))}
            <a
              className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-[#f1efe9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b18d50] md:hidden"
              href="#experience"
              onClick={() => setIsOpen(false)}
            >
              <span>Pengalaman</span>
            </a>
            <a
              className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-[#f1efe9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b18d50] md:hidden"
              href="#about"
              onClick={() => setIsOpen(false)}
            >
              <span>Tentang</span>
            </a>
          </nav>

          {role === "unavailable" && (
            <p className="px-3 pb-3 text-xs text-[#9c3d32]" role="alert">
              Role tidak dapat diverifikasi. Menu khusus staf disembunyikan.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
