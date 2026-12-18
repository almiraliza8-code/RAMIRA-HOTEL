import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AdminLogoutButton from "@/components/admin/admin-logout-button";
import { getCurrentStaff } from "@/lib/session";
import { getManagerOperationalReport } from "@/modules/admin/admin.service";

export const metadata: Metadata = {
  title: "Dashboard Manager | RAMIRA",
  description: "Laporan kinerja petugas dan pembayaran hotel RAMIRA.",
};

const paymentMethodLabels = {
  cash: "Tunai",
  transfer: "Transfer",
  qris: "QRIS",
  debit: "Debit",
  credit: "Kredit",
} as const;

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function ManagerDashboardSkeleton() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#efe9dc] via-[#f7f6f2] to-[#edf1ef] p-5 sm:p-8">
      <div className="mx-auto grid max-w-7xl gap-5">
        <div className="h-20 animate-pulse rounded-2xl bg-[#eae7df]" />
        <div className="h-36 animate-pulse rounded-2xl bg-[#eae7df]" />
        <div className="h-72 animate-pulse rounded-2xl bg-[#eae7df]" />
      </div>
    </main>
  );
}

async function ManagerDashboardContent() {
  await connection();
  const staff = await getCurrentStaff();

  if (!staff) {
    redirect("/admin/login");
  }
  if (staff.role !== "manager") {
    redirect(staff.role === "admin" ? "/admin" : "/petugas");
  }

  let report: Awaited<ReturnType<typeof getManagerOperationalReport>> | null =
    null;
  try {
    report = await getManagerOperationalReport();
  } catch (error) {
    console.error("Load manager report error:", error);
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#efe9dc] via-[#f7f6f2] to-[#edf1ef] text-[#17252d]">
      <header className="border-b border-[#ebe7dd] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:h-16 sm:px-8 sm:py-0 lg:px-10">
          <Link className="w-fit leading-none" href="/manager">
            <span className="block font-serif text-[1.35rem] tracking-[0.16em] text-[#14212b]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.29em] text-[#7b817e]">
              MANAGER DASHBOARD
            </span>
          </Link>
          <AdminLogoutButton />
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
          Laporan baca-saja
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#17252d] sm:text-4xl">
          Selamat datang, {staff.full_name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#747b77]">
          Lihat laporan pembayaran dan kinerja petugas. Dashboard ini bersifat
          baca-saja.
        </p>

        {!report ? (
          <p
            className="mt-7 rounded-xl border border-[#f0d4cf] bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
            role="alert"
          >
            Laporan manager belum dapat dimuat. Silakan coba kembali.
          </p>
        ) : (
          <>
            <section aria-labelledby="payment-report" className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
                    Pembayaran hotel
                  </p>
                  <h2
                    className="mt-2 text-2xl font-semibold tracking-tight text-[#17252d]"
                    id="payment-report"
                  >
                    Ringkasan keuangan
                  </h2>
                </div>
                <p className="text-sm text-[#858b85]">
                  Akumulasi seluruh riwayat pembayaran
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Pendapatan terverifikasi",
                    value: formatPrice(report.totalRevenue),
                  },
                  {
                    label: "Pembayaran berhasil",
                    value: report.successfulPayments.toLocaleString("id-ID"),
                  },
                  {
                    label: "Bukti menunggu",
                    value: report.pendingProofs.toLocaleString("id-ID"),
                  },
                  {
                    label: "Bukti ditolak",
                    value: report.rejectedPayments.toLocaleString("id-ID"),
                  },
                ].map((item) => (
                  <article
                    className="rounded-xl border border-[#e9e5db] bg-white p-5"
                    key={item.label}
                  >
                    <p className="text-sm font-medium text-[#747b77]">
                      {item.label}
                    </p>
                    <p className="mt-3 text-2xl font-semibold tracking-tight text-[#17252d]">
                      {item.value}
                    </p>
                  </article>
                ))}
              </div>

              <section className="mt-5 rounded-xl border border-[#e9e5db] bg-white p-5">
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-[#17252d]">
                    Pendapatan per metode
                  </h3>
                  <p className="mt-1 text-sm text-[#747b77]">
                    Rincian transaksi yang sudah terverifikasi.
                  </p>
                </div>
                {report.paymentMethods.length === 0 ? (
                  <p className="text-sm text-[#747b77]">
                    Belum ada pembayaran terverifikasi.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-sm">
                      <caption className="sr-only">
                        Pendapatan pembayaran berdasarkan metode
                      </caption>
                      <thead className="bg-[#faf9f6] text-xs text-[#747b77]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Metode</th>
                          <th className="px-4 py-3 text-right font-medium">
                            Transaksi
                          </th>
                          <th className="px-4 py-3 text-right font-medium">
                            Pendapatan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eeece6]">
                        {report.paymentMethods.map((method) => (
                          <tr key={method.method}>
                            <td className="px-4 py-3 font-medium text-[#17252d]">
                              {paymentMethodLabels[method.method]}
                            </td>
                            <td className="px-4 py-3 text-right text-[#59635f]">
                              {method.count.toLocaleString("id-ID")}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-[#17252d]">
                              {formatPrice(method.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </section>

            <section aria-labelledby="staff-performance" className="mt-10">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
                Kinerja staf
              </p>
              <h2
                className="mt-2 text-2xl font-semibold tracking-tight text-[#17252d]"
                id="staff-performance"
              >
                Kinerja petugas verifikasi
              </h2>
              <p className="mt-1 text-sm text-[#747b77]">
                Jumlah bukti yang disetujui atau ditolak dan nilai pembayaran
                yang disetujui.
              </p>
              <div className="mt-4 overflow-hidden rounded-xl border border-[#e9e5db] bg-white">
                {report.staffPerformance.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-[#747b77]">
                    Belum ada akun petugas.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left text-sm">
                      <caption className="sr-only">
                        Kinerja verifikasi pembayaran per petugas
                      </caption>
                      <thead className="bg-[#faf9f6] text-xs text-[#747b77]">
                        <tr>
                          <th className="px-5 py-3 font-medium">
                            Nama petugas
                          </th>
                          <th className="px-5 py-3 text-right font-medium">
                            Disetujui
                          </th>
                          <th className="px-5 py-3 text-right font-medium">
                            Ditolak
                          </th>
                          <th className="px-5 py-3 text-right font-medium">
                            Nilai disetujui
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eeece6]">
                        {report.staffPerformance.map((member) => (
                          <tr key={member.id}>
                            <td className="px-5 py-4 font-medium text-[#17252d]">
                              {member.name}
                            </td>
                            <td className="px-5 py-4 text-right text-[#59635f]">
                              {member.approvedCount.toLocaleString("id-ID")}
                            </td>
                            <td className="px-5 py-4 text-right text-[#59635f]">
                              {member.rejectedCount.toLocaleString("id-ID")}
                            </td>
                            <td className="px-5 py-4 text-right font-semibold text-[#17252d]">
                              {formatPrice(member.approvedAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}

export default function ManagerPage() {
  return (
    <Suspense fallback={<ManagerDashboardSkeleton />}>
      <ManagerDashboardContent />
    </Suspense>
  );
}
