import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminLogoutButton from "@/components/admin/admin-logout-button";
import AdminRooms from "@/components/admin/admin-rooms";
import { getCurrentStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Manajemen Kamar | RAMIRA",
  description: "Kelola inventaris kamar hotel RAMIRA.",
};

function AdminRoomsSkeleton() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] p-8">
      <div className="mx-auto grid max-w-5xl gap-5">
        <div className="h-28 animate-pulse rounded-3xl bg-[#eae7df]" />
        <div className="h-96 animate-pulse rounded-3xl bg-[#eae7df]" />
      </div>
    </main>
  );
}

async function AdminRoomsContent() {
  await connection();
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/admin/login");
  }
  if (staff.role !== "admin") {
    redirect(staff.role === "manager" ? "/manager" : "/petugas");
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <header className="border-b border-[#ebe7dd] bg-white">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
          <Link className="leading-none" href="/admin">
            <span className="block font-serif text-[1.35rem] tracking-[0.16em] text-[#14212b]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.29em] text-[#7b817e]">
              STAFF PANEL
            </span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              className="text-xs font-semibold text-[#59635f] hover:text-[#17252d]"
              href="/admin/bookings"
            >
              Booking
            </Link>
            <Link
              className="text-xs font-semibold text-[#59635f] hover:text-[#17252d]"
              href="/admin/payments"
            >
              Pembayaran
            </Link>
            <AdminLogoutButton />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 lg:px-14">
        <AdminRooms />
      </section>
    </main>
  );
}

export default function AdminRoomsPage() {
  return (
    <Suspense fallback={<AdminRoomsSkeleton />}>
      <AdminRoomsContent />
    </Suspense>
  );
}
