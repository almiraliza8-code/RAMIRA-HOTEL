import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import AdminLogoutButton from "@/components/admin/admin-logout-button";
import { getCurrentStaff } from "@/lib/session";
import { getAdminDashboardSummary } from "@/modules/admin/admin.service";

export const metadata: Metadata = {
  title: "Dashboard Admin | RAMIRA",
  description: "Ringkasan operasional dan aktivitas hotel RAMIRA.",
};

function AdminPageSkeleton() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#efe9dc] via-[#f7f6f2] to-[#edf1ef] p-5 sm:p-8">
      <div className="mx-auto grid max-w-7xl gap-5">
        <div className="h-20 animate-pulse rounded-2xl bg-[#eae7df]" />
        <div className="h-32 animate-pulse rounded-2xl bg-[#eae7df]" />
        <div className="h-80 animate-pulse rounded-2xl bg-[#eae7df]" />
      </div>
    </main>
  );
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function bookingStatusLabel(status: string | null) {
  const labels: Record<string, string> = {
    pending: "Menunggu",
    confirmed: "Dikonfirmasi",
    checked_in: "Check-in",
    checked_out: "Check-out",
    cancelled: "Dibatalkan",
  };
  return status ? labels[status] ?? status : "Belum ditentukan";
}

function paymentStatusLabel(status: string | null) {
  const labels: Record<string, string> = {
    unpaid: "Belum lunas",
    paid: "Lunas",
    refunded: "Dikembalikan",
  };
  return status ? labels[status] ?? status : "Belum ditentukan";
}

async function AdminPageContent() {
  await connection();
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/admin/login");
  }
  if (staff.role === "manager") {
    redirect("/manager");
  }
  if (staff.role === "petugas") {
    redirect("/petugas");
  }

  let summary: Awaited<ReturnType<typeof getAdminDashboardSummary>> | null =
    null;
  try {
    summary = await getAdminDashboardSummary();
  } catch (error) {
    console.error("Load admin dashboard error:", error);
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#efe9dc] via-[#f7f6f2] to-[#edf1ef] text-[#17252d]">
      <header className="border-b border-[#ebe7dd] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-0 lg:px-10">
          <Link className="w-fit leading-none" href="/admin">
            <span className="block font-serif text-[1.35rem] tracking-[0.16em] text-[#14212b]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.29em] text-[#7b817e]">
              ADMIN PANEL
            </span>
          </Link>
          <nav
            aria-label="Navigasi admin"
            className="flex flex-wrap items-center gap-1"
          >
            <Link
              aria-current="page"
              className="rounded-lg bg-[#f3efe5] px-3 py-2 text-xs font-semibold text-[#806333]"
              href="/admin"
            >
              Ringkasan
            </Link>
            <Link
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#59635f] transition hover:bg-[#f7f6f2] hover:text-[#17252d]"
              href="/admin/bookings"
            >
              Booking
            </Link>
            <Link
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#59635f] transition hover:bg-[#f7f6f2] hover:text-[#17252d]"
              href="/admin/rooms"
            >
              Kamar
            </Link>
            <Link
              className="rounded-lg px-3 py-2 text-xs font-semibold text-[#59635f] transition hover:bg-[#f7f6f2] hover:text-[#17252d]"
              href="/admin/payments"
            >
              Pembayaran
            </Link>
            <AdminLogoutButton />
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
              Dashboard admin
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#17252d] sm:text-4xl">
              Selamat datang, {staff.full_name}
            </h1>
            <p className="mt-2 text-sm text-[#747b77]">
              Ringkasan operasional dan aktivitas terbaru hotel.
            </p>
          </div>
        </div>

        {!summary ? (
          <p
            className="mt-7 rounded-xl border border-[#f0d4cf] bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
            role="alert"
          >
            Data dashboard belum dapat dimuat. Silakan coba kembali.
          </p>
        ) : (
          <>
            <section aria-label="Ringkasan operasional" className="mt-8">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <article className="rounded-xl border border-[#e9e5db] bg-white p-5">
                  <p className="text-sm font-medium text-[#747b77]">
                    Total booking
                  </p>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-[#17252d]">
                    {summary.totalBookings.toLocaleString("id-ID")}
                  </p>
                  <p className="mt-1 text-xs text-[#858b85]">Semua status</p>
                </article>
                {summary.totalRooms !== null && (
                  <article className="rounded-xl border border-[#e9e5db] bg-white p-5">
                    <p className="text-sm font-medium text-[#747b77]">
                      Total kamar
                    </p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-[#17252d]">
                      {summary.totalRooms.toLocaleString("id-ID")}
                    </p>
                    <p className="mt-1 text-xs text-[#858b85]">
                      Di katalog hotel
                    </p>
                  </article>
                )}
                {summary.verifiedRevenue !== null && (
                  <article className="rounded-xl border border-[#e9e5db] bg-white p-5">
                    <p className="text-sm font-medium text-[#747b77]">
                      Pendapatan terverifikasi
                    </p>
                    <p className="mt-3 text-2xl font-semibold tracking-tight text-[#17252d]">
                      {formatPrice(summary.verifiedRevenue)}
                    </p>
                    <p className="mt-1 text-xs text-[#858b85]">
                      Dari pembayaran sukses
                    </p>
                  </article>
                )}
                {summary.pendingProofs !== null && (
                  <Link
                    className="rounded-xl border border-[#e9e5db] bg-white p-5 transition hover:border-[#c7a86a] hover:bg-[#fffefa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b783e]"
                    href="/admin/payments"
                  >
                    <p className="text-sm font-medium text-[#747b77]">
                      Bukti menunggu review
                    </p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-[#17252d]">
                      {summary.pendingProofs.toLocaleString("id-ID")}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#9b783e]">
                      Buka pembayaran
                    </p>
                  </Link>
                )}
              </div>
            </section>

            <section aria-labelledby="recent-bookings-heading" className="mt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
                    Aktivitas terbaru
                  </p>
                  <h2
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#17252d]"
                    id="recent-bookings-heading"
                  >
                    Booking terbaru
                  </h2>
                </div>
                <Link
                  className="inline-flex h-10 items-center rounded-lg border border-[#e5e1d8] bg-white px-4 text-xs font-semibold text-[#59635f] transition hover:border-[#c7a86a] hover:text-[#17252d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b783e]"
                  href="/admin/bookings"
                >
                  Lihat semua booking
                </Link>
              </div>

              {summary.recentBookings.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-[#d9d4c8] bg-white px-6 py-12 text-center">
                  <h3 className="text-lg font-semibold text-[#17252d]">
                    Belum ada booking
                  </h3>
                  <p className="mt-1 text-sm text-[#747b77]">
                    Booking baru akan muncul di sini.
                  </p>
                </div>
              ) : (
                <div className="mt-4 overflow-hidden rounded-xl border border-[#e9e5db] bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                      <caption className="sr-only">
                        Daftar booking hotel terbaru
                      </caption>
                      <thead className="bg-[#faf9f6] text-xs text-[#747b77]">
                        <tr>
                          <th className="px-5 py-3 font-medium">Tamu</th>
                          <th className="px-5 py-3 font-medium">Kamar</th>
                          <th className="px-5 py-3 font-medium">Tanggal</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="px-5 py-3 font-medium">Pembayaran</th>
                          <th className="px-5 py-3 text-right font-medium">
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eeece6]">
                        {summary.recentBookings.map((booking) => (
                          <tr
                            className="transition-colors hover:bg-[#fcfbf8]"
                            key={booking.bookingCode}
                          >
                            <td className="px-5 py-4">
                              <p className="font-medium text-[#17252d]">
                                {booking.guestName}
                              </p>
                              <p className="mt-1 font-mono text-xs text-[#858b85]">
                                {booking.bookingCode}
                              </p>
                            </td>
                            <td className="px-5 py-4">
                              <p className="font-medium text-[#17252d]">
                                {booking.roomType} · {booking.roomNumber}
                              </p>
                              <p className="mt-1 text-xs text-[#858b85]">
                                {booking.guestCount} tamu
                              </p>
                            </td>
                            <td className="px-5 py-4 text-[#59635f]">
                              <time dateTime={booking.checkIn}>
                                {formatDate(booking.checkIn)}
                              </time>
                              <span className="px-1 text-[#a2a59f]">–</span>
                              <time dateTime={booking.checkOut}>
                                {formatDate(booking.checkOut)}
                              </time>
                            </td>
                            <td className="px-5 py-4">
                              <span className="inline-flex rounded-full bg-[#f3efe5] px-2.5 py-1 text-xs font-medium text-[#806333]">
                                {bookingStatusLabel(booking.bookingStatus)}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                  booking.paymentStatus === "paid"
                                    ? "bg-[#edf4ed] text-[#496d4d]"
                                    : "bg-[#f5f0e7] text-[#806333]"
                                }`}
                              >
                                {paymentStatusLabel(booking.paymentStatus)}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right font-semibold text-[#17252d]">
                              {formatPrice(booking.totalPrice)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminPageContent />
    </Suspense>
  );
}
