import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminLogoutButton from "@/components/admin/admin-logout-button";
import { getCurrentStaff } from "@/lib/session";
import { getRoomOperationsOverview } from "@/modules/admin/rooms.service";

export const metadata: Metadata = {
  title: "Dashboard Petugas | RAMIRA",
  description: "Lihat kamar hotel yang tersedia dan verifikasi pembayaran.",
};

function PetugasDashboardSkeleton() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#efe9dc] via-[#f7f6f2] to-[#edf1ef] p-5 sm:p-8">
      <div className="mx-auto grid max-w-7xl gap-5">
        <div className="h-20 animate-pulse rounded-2xl bg-[#eae7df]" />
        <div className="h-36 animate-pulse rounded-2xl bg-[#eae7df]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#eae7df]" />
      </div>
    </main>
  );
}

async function PetugasDashboardContent() {
  await connection();
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/admin/login");
  }
  if (staff.role !== "petugas") {
    redirect(staff.role === "manager" ? "/manager" : "/admin");
  }

  let roomOverview: Awaited<
    ReturnType<typeof getRoomOperationsOverview>
  > | null = null;
  try {
    roomOverview = await getRoomOperationsOverview();
  } catch (error) {
    console.error("Load petugas available rooms error:", error);
  }

  const availableRooms =
    roomOverview?.rooms.filter((room) => room.status === "available") ?? [];

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#efe9dc] via-[#f7f6f2] to-[#edf1ef] text-[#17252d]">
      <header className="border-b border-[#ebe7dd] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-0 lg:px-10">
          <Link className="w-fit leading-none" href="/petugas">
            <span className="block font-serif text-[1.35rem] tracking-[0.16em] text-[#14212b]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.29em] text-[#7b817e]">
              PETUGAS DASHBOARD
            </span>
          </Link>
          <nav
            aria-label="Navigasi petugas"
            className="flex flex-wrap items-center gap-1"
          >
            <Link
              aria-current="page"
              className="rounded-lg bg-[#f3efe5] px-3 py-2 text-xs font-semibold text-[#806333]"
              href="/petugas"
            >
              Dashboard
            </Link>
            <Link
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#59635f] transition hover:bg-[#f7f6f2] hover:text-[#17252d]"
              href="/petugas/payments"
            >
              Verifikasi pembayaran
            </Link>
            <AdminLogoutButton />
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
          Dashboard petugas
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#17252d] sm:text-4xl">
          Selamat datang, {staff.full_name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#747b77]">
          Pantau kamar yang siap menerima tamu dan verifikasi pembayaran melalui
          menu di atas.
        </p>

        {!roomOverview ? (
          <p
            className="mt-7 rounded-xl border border-[#f0d4cf] bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
            role="alert"
          >
            Data kamar tersedia belum dapat dimuat. Silakan muat ulang halaman.
          </p>
        ) : (
          <section aria-labelledby="available-rooms-heading" className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
                  Inventaris
                </p>
                <h2
                  className="mt-2 text-2xl font-semibold tracking-tight text-[#17252d]"
                  id="available-rooms-heading"
                >
                  Kamar siap menerima tamu
                </h2>
                <p className="mt-1 text-sm text-[#747b77]">
                  Kamar yang saat ini berstatus tersedia.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-[#e9e5db] bg-white px-4 py-3">
                <span className="text-sm text-[#747b77]">Kamar tersedia</span>
                <span className="text-2xl font-semibold tracking-tight text-[#496d4d]">
                  {availableRooms.length.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {availableRooms.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#d9d4c8] bg-white px-6 py-12 text-center">
                <h3 className="text-lg font-semibold text-[#17252d]">
                  Belum ada kamar tersedia
                </h3>
                <p className="mt-1 text-sm text-[#747b77]">
                  Kamar yang siap menerima tamu akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {availableRooms.map((room) => (
                  <article
                    className="rounded-xl border border-[#e9e5db] bg-white p-5"
                    key={room.roomNumber}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9b783e]">
                        {room.roomType}
                      </p>
                      <span className="shrink-0 rounded-full bg-[#edf4ed] px-2.5 py-1 text-xs font-medium text-[#496d4d]">
                        Tersedia
                      </span>
                    </div>
                    <h3 className="mt-2 text-xl font-semibold tracking-tight text-[#17252d]">
                      Kamar {room.roomNumber}
                    </h3>
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#eeece6] pt-4">
                      <div>
                        <p className="text-xs text-[#858b85]">Kapasitas</p>
                        <p className="mt-1 text-sm font-medium text-[#17252d]">
                          {room.capacity} orang
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#858b85]">Harga / malam</p>
                        <p className="mt-1 text-sm font-medium text-[#17252d]">
                          {new Intl.NumberFormat("id-ID", {
                            style: "currency",
                            currency: "IDR",
                            maximumFractionDigits: 0,
                          }).format(room.price)}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}

export default function PetugasPage() {
  return (
    <Suspense fallback={<PetugasDashboardSkeleton />}>
      <PetugasDashboardContent />
    </Suspense>
  );
}
