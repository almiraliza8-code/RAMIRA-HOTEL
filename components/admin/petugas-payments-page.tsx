import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminLogoutButton from "@/components/admin/admin-logout-button";
import AdminPayments from "@/components/admin/admin-payments";
import { getCurrentStaff } from "@/lib/session";

function PaymentsSkeleton() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] p-8">
      <div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-[#eae7df]" />
    </main>
  );
}

async function StaffPaymentsContent() {
  await connection();
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/admin/login");
  }
  if (staff.role !== "petugas") {
    redirect(staff.role === "manager" ? "/manager" : "/admin");
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <header className="border-b border-[#ebe7dd] bg-white">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
          <Link className="leading-none" href="/petugas">
            <span className="block font-serif text-[1.35rem] tracking-[0.16em] text-[#14212b]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.29em] text-[#7b817e]">
              PETUGAS PANEL
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              className="text-xs font-semibold text-[#59635f] hover:text-[#17252d]"
              href="/petugas"
            >
              Kamar tersedia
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

export default function PetugasPaymentsPage() {
  return (
    <Suspense fallback={<PaymentsSkeleton />}>
      <StaffPaymentsContent />
    </Suspense>
  );
}
