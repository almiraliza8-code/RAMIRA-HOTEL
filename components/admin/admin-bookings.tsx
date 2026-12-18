"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import type { StaffRole } from "@/lib/session";

const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
]);
const bookingItemSchema = z.object({
  bookingCode: z.string(),
  guestName: z.string(),
  guestEmail: z.string(),
  guestPhone: z.string(),
  roomNumber: z.string(),
  roomType: z.string(),
  guestCount: z.number(),
  checkIn: z.string(),
  checkOut: z.string(),
  totalNights: z.number(),
  totalPrice: z.number().nullable(),
  bookingStatus: bookingStatusSchema.nullable(),
  paymentStatus: z.enum(["unpaid", "paid", "refunded"]).nullable(),
  notes: z.string().nullable(),
  createdAt: z.string().nullable(),
  latestPayment: z
    .object({
      paymentCode: z.string(),
      method: z.enum(["cash", "transfer", "qris", "debit", "credit"]),
      status: z.enum(["pending", "success", "failed", "refunded"]).nullable(),
      proofAvailable: z.boolean(),
    })
    .nullable(),
});
const listResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.array(bookingItemSchema).optional(),
  pagination: z
    .object({
      page: z.number(),
      limit: z.number(),
      total: z.number(),
      totalPages: z.number(),
    })
    .optional(),
});
const updateResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

type BookingItem = z.infer<typeof bookingItemSchema>;
type BookingStatus = z.infer<typeof bookingStatusSchema>;
type StatusFilter = "all" | BookingStatus;

const pageSize = 10;

const statusLabels: Record<BookingStatus, string> = {
  pending: "Menunggu",
  confirmed: "Dikonfirmasi",
  checked_in: "Check-in",
  checked_out: "Check-out",
  cancelled: "Dibatalkan",
};
const paymentStatusLabels = {
  unpaid: "Belum lunas",
  paid: "Lunas",
  refunded: "Dikembalikan",
} as const;
const paymentTransactionStatusLabels = {
  pending: "menunggu",
  success: "berhasil",
  failed: "gagal",
  refunded: "dikembalikan",
} as const;
const actionLabels: Record<BookingStatus, string> = {
  pending: "Tandai menunggu",
  confirmed: "Konfirmasi booking",
  checked_in: "Proses check-in",
  checked_out: "Proses check-out",
  cancelled: "Batalkan booking",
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

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function availableActions(
  booking: BookingItem,
  userRole: StaffRole
): BookingStatus[] {
  if (!booking.bookingStatus) {
    return [];
  }

  if (userRole === "petugas") {
    if (
      booking.bookingStatus === "confirmed" &&
      booking.paymentStatus === "paid"
    ) {
      return ["checked_in"];
    }
    if (
      booking.bookingStatus === "checked_in" &&
      booking.paymentStatus === "paid"
    ) {
      return ["checked_out"];
    }
    return [];
  }

  const actions: BookingStatus[] = [];
  if (
    booking.bookingStatus === "pending" &&
    booking.paymentStatus === "paid"
  ) {
    actions.push("confirmed");
  }
  if (
    ["pending", "confirmed"].includes(booking.bookingStatus) &&
    ["unpaid", "refunded"].includes(booking.paymentStatus ?? "")
  ) {
    actions.push("cancelled");
  }
  if (
    booking.bookingStatus === "confirmed" &&
    booking.paymentStatus === "paid"
  ) {
    actions.push("checked_in");
  }
  if (
    booking.bookingStatus === "checked_in" &&
    booking.paymentStatus === "paid"
  ) {
    actions.push("checked_out");
  }
  return actions;
}

export default function AdminBookings({
  userRole,
}: {
  userRole: StaffRole;
}) {
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [busyBookingCode, setBusyBookingCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadBookings() {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
        status,
        q: query,
      });

      try {
        const response = await fetch(`/api/admin/bookings?${params}`, {
          cache: "no-store",
        });
        const payload: unknown = await response.json();
        const parsed = listResponseSchema.safeParse(payload);

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!parsed.success) {
          throw new Error("Respons daftar booking tidak dapat diproses.");
        }
        if (
          !response.ok ||
          !parsed.data.success ||
          !parsed.data.data ||
          !parsed.data.pagination
        ) {
          throw new Error(parsed.data.message ?? "Gagal mengambil daftar booking.");
        }

        if (isActive) {
          setBookings(parsed.data.data);
          setTotal(parsed.data.pagination.total);
          setTotalPages(parsed.data.pagination.totalPages);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Terjadi kesalahan saat mengambil daftar booking."
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadBookings();
    return () => {
      isActive = false;
    };
  }, [page, query, reloadKey, router, status]);

  function searchBookings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  }

  async function changeStatus(
    booking: BookingItem,
    nextStatus: BookingStatus
  ) {
    const confirmation =
      nextStatus === "cancelled"
        ? `Batalkan booking ${booking.bookingCode}? Tindakan ini tidak dapat dibatalkan.`
        : `Ubah status booking ${booking.bookingCode} menjadi ${statusLabels[nextStatus]}?`;
    if (!window.confirm(confirmation)) {
      return;
    }

    setError(null);
    setNotice(null);
    setBusyBookingCode(booking.bookingCode);
    try {
      const response = await fetch(
        `/api/admin/bookings/${booking.bookingCode}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingStatus: nextStatus }),
        }
      );
      const payload: unknown = await response.json();
      const parsed = updateResponseSchema.safeParse(payload);

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!parsed.success) {
        throw new Error("Respons perubahan status tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Status booking gagal diubah.");
      }

      setNotice(parsed.data.message ?? "Status booking berhasil diperbarui.");
      setReloadKey((current) => current + 1);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Terjadi kesalahan saat memperbarui status booking."
      );
    } finally {
      setBusyBookingCode(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
            Reservasi
          </p>
          <h1 className="mt-2 font-serif text-4xl text-[#17252d]">
            Manajemen booking
          </h1>
        </div>
        <p className="text-sm text-[#747b77]">{total} booking</p>
      </div>

      <form
        className="mb-6 grid gap-3 rounded-[1.35rem] border border-[#e9e5db] bg-white p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
        onSubmit={searchBookings}
      >
        <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
          Cari booking
          <input
            className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
            maxLength={100}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Kode booking, nama, atau email"
            value={searchInput}
          />
        </label>
        <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
          Status booking
          <select
            className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
            onChange={(event) => {
              const nextStatus = z
                .enum([
                  "all",
                  "pending",
                  "confirmed",
                  "checked_in",
                  "checked_out",
                  "cancelled",
                ])
                .safeParse(event.target.value);
              if (nextStatus.success) {
                setStatus(nextStatus.data);
              }
              setPage(1);
            }}
            value={status}
          >
            <option value="all">Semua status</option>
            {bookingStatusSchema.options.map((bookingStatus) => (
              <option key={bookingStatus} value={bookingStatus}>
                {statusLabels[bookingStatus]}
              </option>
            ))}
          </select>
        </label>
        <button
          className="inline-flex h-11 items-center justify-center rounded-full bg-[#17252d] px-5 text-sm font-semibold text-white transition hover:bg-[#263b44]"
          type="submit"
        >
          Cari booking
        </button>
      </form>
      <p className="mb-5 text-xs leading-5 text-[#747b77]">
        Konfirmasi dan check-in membutuhkan pembayaran lunas. Pembatalan
        booking lunas belum tersedia sampai alur refund diterapkan.
      </p>

      {error && (
        <p
          className="mb-5 rounded-xl bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="mb-5 rounded-xl border border-[#cbdcc9] bg-[#f0f6ef] px-4 py-3 text-sm text-[#496d4d]"
          role="status"
        >
          {notice}
        </p>
      )}

      {isLoading ? (
        <div className="grid gap-4" aria-label="Memuat daftar booking">
          {[1, 2].map((item) => (
            <div
              className="h-72 animate-pulse rounded-[1.5rem] bg-[#eae7df]"
              key={item}
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#d9d4c8] bg-white px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-[#17252d]">
            {query || status !== "all"
              ? "Booking tidak ditemukan"
              : "Belum ada booking"}
          </h2>
          <p className="mt-2 text-sm text-[#747b77]">
            {query || status !== "all"
              ? "Coba ubah kata pencarian atau filter status."
              : "Booking baru akan muncul di halaman ini."}
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {bookings.map((booking) => {
            const actions = availableActions(booking, userRole);
            return (
              <article
                className="rounded-[1.5rem] border border-[#e9e5db] bg-white p-5 shadow-[0_12px_36px_rgba(27,37,40,0.04)] sm:p-7"
                key={booking.bookingCode}
              >
                <div className="flex flex-col justify-between gap-4 border-b border-[#eeece6] pb-5 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#858b85]">
                      Kode booking
                    </p>
                    <p className="mt-2 font-mono text-sm font-semibold tracking-wide text-[#17252d]">
                      {booking.bookingCode}
                    </p>
                    {booking.createdAt && (
                      <p className="mt-2 text-xs text-[#858b85]">
                        Dibuat{" "}
                        {new Intl.DateTimeFormat("id-ID", {
                          dateStyle: "medium",
                          timeZone: "UTC",
                        }).format(new Date(booking.createdAt))}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#f3efe5] px-3 py-1.5 text-xs font-semibold text-[#806333]">
                      {booking.bookingStatus
                        ? statusLabels[booking.bookingStatus]
                        : "Status belum ditentukan"}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        booking.paymentStatus === "paid"
                          ? "bg-[#edf4ed] text-[#496d4d]"
                          : "bg-[#f5f0e7] text-[#806333]"
                      }`}
                    >
                      {booking.paymentStatus
                        ? paymentStatusLabels[booking.paymentStatus]
                        : "Pembayaran belum ditentukan"}
                    </span>
                  </div>
                </div>

                <div className="grid gap-5 py-5 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <p className="text-xs text-[#858b85]">Data pemesan</p>
                    <p className="mt-1 text-sm font-semibold text-[#17252d]">
                      {booking.guestName}
                    </p>
                    <p className="mt-1 break-all text-xs text-[#747b77]">
                      {booking.guestEmail}
                    </p>
                    <p className="mt-1 text-xs text-[#747b77]">
                      {booking.guestPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#858b85]">Kamar & tamu</p>
                    <p className="mt-1 text-sm font-semibold text-[#17252d]">
                      {booking.roomType} · {booking.roomNumber}
                    </p>
                    <p className="mt-1 text-xs text-[#747b77]">
                      {booking.guestCount} tamu · {booking.totalNights} malam
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#858b85]">Tanggal menginap</p>
                    <p className="mt-1 text-sm font-medium text-[#17252d]">
                      {formatDate(booking.checkIn)}
                    </p>
                    <p className="mt-1 text-xs text-[#747b77]">
                      sampai {formatDate(booking.checkOut)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#eeece6] pt-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0">
                    {booking.totalPrice !== null && (
                      <p className="font-serif text-xl font-semibold text-[#17252d]">
                        {formatPrice(booking.totalPrice)}
                      </p>
                    )}
                    {booking.latestPayment && (
                      <div className="mt-1 text-xs text-[#747b77]">
                        <p className="break-all">
                          Transaksi {paymentMethodLabels[booking.latestPayment.method]} ·{" "}
                          {booking.latestPayment.paymentCode} ·{" "}
                          {booking.latestPayment.status
                            ? paymentTransactionStatusLabels[
                                booking.latestPayment.status
                              ]
                            : "status tidak diketahui"}
                        </p>
                        {booking.latestPayment.proofAvailable &&
                          userRole !== "petugas" && (
                            <a
                              className="mt-2 inline-flex font-semibold text-[#806333] underline underline-offset-2 hover:text-[#17252d]"
                              href={`/api/admin/payments/${booking.latestPayment.paymentCode}/proof`}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              Lihat bukti transfer
                            </a>
                          )}
                      </div>
                    )}
                    {booking.notes && (
                      <p className="mt-2 text-xs leading-5 text-[#747b77]">
                        Catatan pemesan: {booking.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {actions.length > 0 ? (
                      actions.map((action) => (
                        <button
                          className={`inline-flex h-10 items-center justify-center rounded-full px-4 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                            action === "cancelled"
                              ? "border border-[#d9c2bd] text-[#9c3d32] hover:bg-[#fbefed]"
                              : "bg-[#17252d] text-white hover:bg-[#263b44]"
                          }`}
                          disabled={busyBookingCode !== null}
                          key={action}
                          onClick={() => void changeStatus(booking, action)}
                          type="button"
                        >
                          {busyBookingCode === booking.bookingCode
                            ? "Memproses..."
                            : actionLabels[action]}
                        </button>
                      ))
                    ) : (
                      <p className="text-xs text-[#858b85]">
                        Tidak ada perubahan status yang tersedia.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Halaman daftar booking"
          className="mt-7 flex items-center justify-center gap-4"
        >
          <button
            className="h-10 rounded-full border border-[#e5e1d8] px-4 text-xs font-semibold text-[#59635f] disabled:cursor-not-allowed disabled:opacity-40"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((current) => current - 1)}
            type="button"
          >
            Sebelumnya
          </button>
          <span className="text-xs text-[#747b77]">
            Halaman {page} dari {totalPages}
          </span>
          <button
            className="h-10 rounded-full border border-[#e5e1d8] px-4 text-xs font-semibold text-[#59635f] disabled:cursor-not-allowed disabled:opacity-40"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((current) => current + 1)}
            type="button"
          >
            Berikutnya
          </button>
        </nav>
      )}
    </div>
  );
}
