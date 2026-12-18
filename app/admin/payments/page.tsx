import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminLogoutButton from "@/components/admin/admin-logout-button";
import AdminPayments from "@/components/admin/admin-payments";
import { getCurrentStaff } from "@/lib/session";

export const metadata: Metadata = {
  title: "Verifikasi Pembayaran | RAMIRA",
  description: "Tinjau dan verifikasi bukti transfer booking RAMIRA.",
};

function AdminPaymentsSkeleton() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] p-8">
      <div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-[#eae7df]" />
    </main>
  );
}

async function AdminPaymentsContent() {
  await connection();
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/admin/login");
  }
  if (staff.role === "manager") {
    redirect("/manager");
  }
  if (staff.role === "petugas") {
    redirect("/petugas/payments");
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
          <div className="flex items-center gap-3">
            <Link
              className="text-xs font-semibold text-[#59635f] hover:text-[#17252d]"
              href="/admin/rooms"
            >
              Kamar
            </Link>
            <Link
              className="text-xs font-semibold text-[#59635f] hover:text-[#17252d]"
              href="/admin/bookings"
            >
              Booking
            </Link>
            <Link
              className="text-xs font-semibold text-[#59635f] hover:text-[#17252d]"
              href="/admin"
            >
              Panel utama
            </Link>
            <AdminLogoutButton />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 lg:px-14">
        <AdminPayments />
      </section>
    </main>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<AdminPaymentsSkeleton />}>
      <AdminPaymentsContent />
    </Suspense>
  );
}
