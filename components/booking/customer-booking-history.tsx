"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { z } from "zod";

const bookingSchema = z.object({
  bookingCode: z.string(),
  guestCount: z.number(),
  checkIn: z.string(),
  checkOut: z.string(),
  totalNights: z.number(),
  totalPrice: z.number(),
  bookingStatus: z.string().nullable(),
  paymentStatus: z.string().nullable(),
  createdAt: z.string().nullable(),
  room: z.object({ roomNumber: z.string(), type: z.string() }),
  guestName: z.string(),
  receipt: z
    .object({
      receiptNumber: z.string(),
      bookingCode: z.string(),
      guestName: z.string(),
      guestEmail: z.string(),
      roomNumber: z.string(),
      roomType: z.string(),
      guestCount: z.number(),
      checkIn: z.string(),
      checkOut: z.string(),
      totalNights: z.number(),
      method: z.string(),
      amount: z.number(),
      paidAt: z.string(),
    })
    .nullable(),
  hotelCard: z
    .object({
      cardNumber: z.string(),
      bookingCode: z.string(),
      guestName: z.string(),
      roomNumber: z.string(),
      roomType: z.string(),
      guestCount: z.number(),
      checkIn: z.string(),
      checkOut: z.string(),
      status: z.string(),
    })
    .nullable(),
});

const historyResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.array(bookingSchema).optional(),
  pagination: z
    .object({
      page: z.number(),
      totalPages: z.number(),
    })
    .optional(),
});

type Booking = z.infer<typeof bookingSchema>;

const bookingStatusLabels: Record<string, string> = {
  pending: "Menunggu konfirmasi",
  confirmed: "Terkonfirmasi",
  checked_in: "Sedang menginap",
  checked_out: "Selesai menginap",
  cancelled: "Dibatalkan",
};

const paymentStatusLabels: Record<string, string> = {
  unpaid: "Belum dibayar",
  paid: "Lunas",
  refunded: "Dikembalikan",
};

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

function statusLabel(
  status: string | null,
  labels: Record<string, string>
) {
  return status
    ? labels[status] ?? status.replaceAll("_", " ")
    : "Belum ditentukan";
}

function paymentStatusStyle(status: string | null) {
  if (status === "paid") {
    return "bg-[#edf4ed] text-[#496d4d]";
  }
  if (status === "refunded") {
    return "bg-[#f1f0ed] text-[#626c66]";
  }
  return "bg-[#faf3e6] text-[#846737]";
}

export default function CustomerBookingHistory() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [phone, setPhone] = useState("");
  const [hasLookedUp, setHasLookedUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [printingBookingCode, setPrintingBookingCode] = useState<string | null>(
    null
  );

  async function loadBookings(lookupPhone: string, nextPage: number) {
    const response = await fetch("/api/bookings/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: lookupPhone, page: nextPage, limit: 10 }),
    });
    const payload: unknown = await response.json();
    const parsed = historyResponseSchema.safeParse(payload);

    if (!parsed.success || !response.ok || !parsed.data.success || !parsed.data.data) {
      throw new Error(parsed.data?.message ?? "Riwayat booking tidak dapat dimuat.");
    }

    setBookings(parsed.data.data);
    setPage(nextPage);
    setTotalPages(parsed.data.pagination?.totalPages ?? 1);
  }

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBookings([]);
    setHasLookedUp(false);
    setIsSubmitting(true);

    try {
      await loadBookings(phone.trim(), 1);
      setHasLookedUp(true);
    } catch (lookupError) {
      setError(
        lookupError instanceof Error
          ? lookupError.message
          : "Terjadi kesalahan saat mencari booking."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function changePage(nextPage: number) {
    setError(null);
    setIsSubmitting(true);
    try {
      await loadBookings(phone.trim(), nextPage);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Riwayat booking tidak dapat dimuat."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function printBooking(bookingCode: string) {
    setPrintingBookingCode(bookingCode);
    window.setTimeout(() => {
      window.print();
      setPrintingBookingCode(null);
    }, 0);
  }

  return (
    <section className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 lg:px-14">
      <form
        className="mb-8 grid gap-4 rounded-[1.75rem] border border-[#e9e5db] bg-white p-6 shadow-[0_16px_50px_rgba(27,37,40,0.06)] sm:p-8"
        onSubmit={handleLookup}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9b783e]">
            Cari reservasi
          </p>
          <h2 className="mt-2 font-serif text-2xl text-[#17252d]">
            Masukkan nomor telepon
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#747b77]">
            Gunakan nomor telepon yang dicantumkan saat membuat booking.
          </p>
        </div>
        <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
          Nomor telepon
          <input
            autoComplete="tel"
            className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
            maxLength={20}
            minLength={7}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Contoh: 081234567890"
            required
            type="tel"
            value={phone}
          />
        </label>
        <p className="rounded-xl border-l-4 border-[#c7a86a] bg-[#fbf6e9] px-4 py-3 text-xs leading-5 text-[#735b31]">
          Riwayat booking dapat dilihat oleh siapa pun yang mengetahui nomor ini.
        </p>
        <button
          className="h-12 rounded-full bg-[#17252d] px-6 text-sm font-semibold text-white transition hover:bg-[#263b44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50] disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Mencari booking..." : "Lihat booking"}
        </button>
      </form>

      {error && (
        <p
          className="mb-6 rounded-xl bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
          role="alert"
        >
          {error}
        </p>
      )}

      {!hasLookedUp && !error && (
        <div className="mb-8 rounded-[1.75rem] border border-dashed border-[#d9d4c9] bg-white/70 px-6 py-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#f1eee6] text-[#9b783e]">
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="M7 4.5h10A2.5 2.5 0 0 1 19.5 7v13l-3.5-2-4 2-4-2-3.5 2V7A2.5 2.5 0 0 1 7 4.5Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
              <path
                d="M8 9h8M8 12.5h5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
          </span>
          <h2 className="mt-4 font-serif text-2xl text-[#17252d]">
            Semua reservasi Anda, di satu tempat
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#737a75]">
            Masukkan nomor telepon yang digunakan saat memesan untuk melihat
            status booking, pembayaran, dan dokumen hotel.
          </p>
        </div>
      )}

      {hasLookedUp && bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#d9d4c9] bg-white px-6 py-14 text-center">
          <h2 className="font-serif text-2xl text-[#17252d]">
            Belum ada booking
          </h2>
          <p className="mt-2 text-sm text-[#737a75]">
            Tidak ada booking dengan nomor telepon tersebut.
          </p>
          <Link
            className="mt-5 inline-flex rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white"
            href="/rooms"
          >
            Cari kamar
          </Link>
        </div>
      ) : hasLookedUp ? (
        <div className="grid gap-6">
          {bookings.map((booking) => (
            <article
              className="overflow-hidden rounded-3xl border border-[#e9e5db] bg-white shadow-[0_16px_50px_rgba(27,37,40,0.05)]"
              key={booking.bookingCode}
            >
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ebe7dd] p-5 sm:p-7">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
                    {booking.room.type} · Kamar {booking.room.roomNumber}
                  </p>
                  <h2 className="mt-2 break-all font-mono text-lg font-semibold text-[#17252d]">
                    {booking.bookingCode}
                  </h2>
                  <p className="mt-2 text-sm text-[#747b77]">
                    {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
                    {" · "}
                    {booking.totalNights} malam · {booking.guestCount} tamu
                  </p>
                </div>
                <div className="text-sm sm:text-right">
                  <p className="font-serif text-xl font-semibold text-[#17252d]">
                    {formatPrice(booking.totalPrice)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 sm:justify-end">
                    <span className="rounded-full bg-[#f1f0ed] px-3 py-1.5 text-xs font-medium text-[#626c66]">
                      {statusLabel(booking.bookingStatus, bookingStatusLabels)}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${paymentStatusStyle(booking.paymentStatus)}`}
                    >
                      {statusLabel(booking.paymentStatus, paymentStatusLabels)}
                    </span>
                  </div>
                </div>
              </header>

              {booking.receipt && booking.hotelCard ? (
                <div
                  className={
                    printingBookingCode === booking.bookingCode
                      ? "payment-document-print grid gap-5 p-5 sm:p-7"
                      : "grid gap-5 p-5 sm:p-7"
                  }
                >
                  <section className="rounded-2xl border border-[#d9d4c8] p-5 sm:p-7">
                    <div className="text-center">
                      <p className="font-serif text-2xl font-semibold tracking-[0.12em] text-[#17252d]">
                        RAMIRA
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-[0.15em] text-[#858b85]">
                        Struk pembayaran · {booking.receipt.receiptNumber}
                      </p>
                    </div>
                    <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-[#858b85]">Nama tamu</dt>
                        <dd className="mt-1 font-semibold">{booking.receipt.guestName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#858b85]">Email pemesan</dt>
                        <dd className="mt-1 break-all font-semibold">{booking.receipt.guestEmail}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#858b85]">Kamar</dt>
                        <dd className="mt-1 font-semibold">
                          {booking.receipt.roomType} · {booking.receipt.roomNumber}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#858b85]">Tanggal menginap</dt>
                        <dd className="mt-1 font-semibold">
                          {formatDate(booking.receipt.checkIn)} – {formatDate(booking.receipt.checkOut)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#858b85]">Durasi dan tamu</dt>
                        <dd className="mt-1 font-semibold">
                          {booking.receipt.totalNights} malam · {booking.receipt.guestCount} tamu
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#858b85]">Metode pembayaran</dt>
                        <dd className="mt-1 font-semibold capitalize">
                          {booking.receipt.method}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#858b85]">Waktu verifikasi</dt>
                        <dd className="mt-1 font-semibold">
                          {new Intl.DateTimeFormat("id-ID", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(new Date(booking.receipt.paidAt))}
                        </dd>
                      </div>
                      <div className="border-t border-[#e9e5db] pt-3 sm:col-span-2">
                        <dt className="text-xs text-[#858b85]">Total dibayar</dt>
                        <dd className="mt-1 font-serif text-xl font-semibold">
                          {formatPrice(booking.receipt.amount)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <section className="overflow-hidden rounded-2xl bg-[#17252d] text-white">
                    <header className="flex items-start justify-between border-b border-white/15 px-5 py-4 sm:px-7">
                      <div>
                        <p className="font-serif text-xl tracking-[0.12em]">RAMIRA</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.15em] text-white/60">
                          Kartu tamu hotel · {booking.hotelCard.cardNumber}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#d7bb82] px-3 py-1 text-xs font-bold uppercase text-[#17252d]">
                        Pembayaran lunas
                      </span>
                    </header>
                    <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:px-7">
                      <div>
                        <p className="text-xs text-white/60">Nama tamu</p>
                        <p className="mt-1 font-semibold">{booking.hotelCard.guestName}</p>
                        <p className="mt-4 text-xs text-white/60">Kode booking</p>
                        <p className="mt-1 break-all font-mono text-sm">
                          {booking.hotelCard.bookingCode}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/10 px-7 py-4 text-center">
                        <p className="text-xs uppercase tracking-[0.14em] text-white/60">
                          Nomor kamar
                        </p>
                        <p className="mt-1 font-serif text-4xl font-semibold text-[#e2c992]">
                          {booking.hotelCard.roomNumber}
                        </p>
                        <p className="mt-1 text-xs text-white/70">
                          {booking.hotelCard.roomType}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 border-t border-white/15 p-5 text-sm sm:px-7">
                      <p>Check-in: {formatDate(booking.hotelCard.checkIn)}</p>
                      <p>Check-out: {formatDate(booking.hotelCard.checkOut)}</p>
                      <p className="col-span-2">{booking.hotelCard.guestCount} tamu</p>
                    </div>
                  </section>
                  <button
                    className="rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#263b44]"
                    onClick={() => printBooking(booking.bookingCode)}
                    type="button"
                  >
                    Cetak / Simpan struk dan kartu hotel
                  </button>
                </div>
              ) : booking.paymentStatus === "paid" ? (
                <p className="p-5 text-sm text-[#9c3d32]" role="alert">
                  Pembayaran tercatat lunas, tetapi dokumen booking belum tersedia.
                  Silakan hubungi pihak hotel.
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
                  <p className="text-sm text-[#747b77]">
                    Struk dan kartu kamar terbit otomatis setelah pembayaran diverifikasi.
                  </p>
                  <Link
                    className="rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#263b44]"
                    href={`/payment/${booking.bookingCode}`}
                  >
                    Lanjutkan pembayaran
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : null}

      {hasLookedUp && totalPages > 1 && (
        <nav
          aria-label="Halaman riwayat booking"
          className="mt-7 flex items-center justify-between"
        >
          <button
            className="rounded-full border border-[#e5e1d8] px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            disabled={page <= 1 || isSubmitting}
            onClick={() => void changePage(page - 1)}
            type="button"
          >
            Sebelumnya
          </button>
          <span className="text-sm text-[#747b77]">
            Halaman {page} dari {totalPages}
          </span>
          <button
            className="rounded-full border border-[#e5e1d8] px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            disabled={page >= totalPages || isSubmitting}
            onClick={() => void changePage(page + 1)}
            type="button"
          >
            Berikutnya
          </button>
        </nav>
      )}
    </section>
  );
}
