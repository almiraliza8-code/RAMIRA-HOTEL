"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

const paymentItemSchema = z.object({
  paymentCode: z.string(),
  amount: z.number(),
  createdAt: z.string().nullable(),
  booking: z.object({
    bookingCode: z.string(),
    guestName: z.string(),
    guestEmail: z.string(),
    roomNumber: z.string(),
    roomType: z.string(),
    guestCount: z.number(),
    checkIn: z.string(),
    checkOut: z.string(),
    bookingStatus: z.string().nullable(),
  }),
});

const listResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.array(paymentItemSchema).optional(),
  pagination: z
    .object({
      page: z.number(),
      limit: z.number(),
      total: z.number(),
      totalPages: z.number(),
    })
    .optional(),
});

const reviewResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      documentsIssued: z.boolean(),
      documents: z.object({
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
      }),
    })
    .optional(),
});

type PaymentItem = z.infer<typeof paymentItemSchema>;
type IssuedDocuments = NonNullable<
  z.infer<typeof reviewResponseSchema>["data"]
>["documents"];

const pageSize = 10;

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

export default function AdminPayments() {
  const router = useRouter();
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>(
    {}
  );
  const [busyPaymentCode, setBusyPaymentCode] = useState<string | null>(null);
  const [issuedDocuments, setIssuedDocuments] =
    useState<IssuedDocuments | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadPayments() {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/admin/payments?page=${page}&limit=${pageSize}`,
          { cache: "no-store" }
        );
        const payload: unknown = await response.json();
        const parsed = listResponseSchema.safeParse(payload);

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!parsed.success) {
          throw new Error("Respons antrean pembayaran tidak dapat diproses.");
        }
        if (
          !response.ok ||
          !parsed.data.success ||
          !parsed.data.data ||
          !parsed.data.pagination
        ) {
          throw new Error(
            parsed.data.message ?? "Gagal mengambil antrean pembayaran."
          );
        }

        if (isActive) {
          setPayments(parsed.data.data);
          setTotal(parsed.data.pagination.total);
          setTotalPages(parsed.data.pagination.totalPages);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Terjadi kesalahan saat mengambil antrean pembayaran."
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadPayments();
    return () => {
      isActive = false;
    };
  }, [page, router]);

  async function reviewPayment(
    payment: PaymentItem,
    decision: "verify" | "reject"
  ) {
    const notes = rejectionNotes[payment.paymentCode]?.trim();
    if (decision === "reject" && !notes) {
      setError("Tuliskan alasan sebelum menolak bukti pembayaran.");
      return;
    }

    const confirmationMessage =
      decision === "verify"
        ? `Verifikasi pembayaran ${payment.paymentCode} dan tandai booking LUNAS?`
        : `Tolak bukti pembayaran ${payment.paymentCode}?`;
    if (
      !window.confirm(
        confirmationMessage
      )
    ) {
      return;
    }

    setError(null);
    setNotice(null);
    setIssuedDocuments(null);
    setBusyPaymentCode(payment.paymentCode);

    try {
      const response = await fetch(
        `/api/admin/payments/${payment.paymentCode}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ decision, notes }),
        }
      );
      const payload: unknown = await response.json();
      const parsed = reviewResponseSchema.safeParse(payload);

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!parsed.success) {
        throw new Error("Respons keputusan pembayaran tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Keputusan pembayaran gagal.");
      }

      setPayments((current) =>
        current.filter((item) => item.paymentCode !== payment.paymentCode)
      );
      setTotal((current) => Math.max(0, current - 1));
      setNotice(parsed.data.message ?? "Keputusan pembayaran tersimpan.");
      if (decision === "verify" && parsed.data.data?.documentsIssued) {
        setIssuedDocuments(parsed.data.data.documents);
      }

      if (payments.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Terjadi kesalahan saat memproses keputusan."
      );
    } finally {
      setBusyPaymentCode(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
            Pembayaran
          </p>
          <h1 className="mt-2 font-serif text-4xl text-[#17252d]">
            Verifikasi bukti transfer
          </h1>
        </div>
        <p className="text-sm text-[#747b77]">
          {total} bukti menunggu pemeriksaan
        </p>
      </div>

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

      {issuedDocuments?.receipt && issuedDocuments.hotelCard && (
        <div className="payment-document-print mt-6 grid gap-5 rounded-3xl border border-[#e9e5db] bg-white p-5 sm:p-7">
          <section className="rounded-2xl border border-[#d9d4c8] p-5 sm:p-7">
            <header className="text-center">
              <p className="font-serif text-2xl font-semibold tracking-[0.12em] text-[#17252d]">
                RAMIRA
              </p>
              <p className="mt-1 text-xs uppercase tracking-[0.15em] text-[#858b85]">
                Struk pembayaran · {issuedDocuments.receipt.receiptNumber}
              </p>
            </header>
            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#858b85]">Nama tamu</dt>
                <dd className="mt-1 font-semibold">
                  {issuedDocuments.receipt.guestName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#858b85]">Email pemesan</dt>
                <dd className="mt-1 break-all font-semibold">
                  {issuedDocuments.receipt.guestEmail}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#858b85]">Booking dan kamar</dt>
                <dd className="mt-1 font-semibold">
                  {issuedDocuments.receipt.bookingCode} ·{" "}
                  {issuedDocuments.receipt.roomType}{" "}
                  {issuedDocuments.receipt.roomNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#858b85]">Tanggal menginap</dt>
                <dd className="mt-1 font-semibold">
                  {formatDate(issuedDocuments.receipt.checkIn)} –{" "}
                  {formatDate(issuedDocuments.receipt.checkOut)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#858b85]">Durasi dan tamu</dt>
                <dd className="mt-1 font-semibold">
                  {issuedDocuments.receipt.totalNights} malam ·{" "}
                  {issuedDocuments.receipt.guestCount} tamu
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#858b85]">Metode pembayaran</dt>
                <dd className="mt-1 font-semibold capitalize">
                  {issuedDocuments.receipt.method}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#858b85]">Total dibayar</dt>
                <dd className="mt-1 font-serif text-xl font-semibold">
                  {formatPrice(issuedDocuments.receipt.amount)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="overflow-hidden rounded-2xl bg-[#17252d] text-white">
            <header className="border-b border-white/15 px-5 py-4 sm:px-7">
              <p className="font-serif text-xl tracking-[0.12em]">RAMIRA</p>
              <p className="mt-1 text-xs uppercase tracking-[0.15em] text-white/60">
                Kartu tamu hotel · {issuedDocuments.hotelCard.cardNumber}
              </p>
            </header>
            <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:px-7">
              <div>
                <p className="text-xs text-white/60">Nama tamu</p>
                <p className="mt-1 font-semibold">
                  {issuedDocuments.hotelCard.guestName}
                </p>
                <p className="mt-4 text-xs text-white/60">Kode booking</p>
                <p className="mt-1 break-all font-mono text-sm">
                  {issuedDocuments.hotelCard.bookingCode}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 px-7 py-4 text-center">
                <p className="text-xs uppercase tracking-[0.14em] text-white/60">
                  Nomor kamar
                </p>
                <p className="mt-1 font-serif text-4xl font-semibold text-[#e2c992]">
                  {issuedDocuments.hotelCard.roomNumber}
                </p>
                <p className="mt-1 text-xs text-white/70">
                  {issuedDocuments.hotelCard.roomType}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-white/15 p-5 text-sm sm:px-7">
              <p>
                Check-in: {formatDate(issuedDocuments.hotelCard.checkIn)}
              </p>
              <p>
                Check-out: {formatDate(issuedDocuments.hotelCard.checkOut)}
              </p>
              <p className="col-span-2">
                {issuedDocuments.hotelCard.guestCount} tamu
              </p>
            </div>
          </section>
          <button
            className="rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#263b44]"
            onClick={() => window.print()}
            type="button"
          >
            Cetak / Simpan struk dan kartu hotel
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4" aria-label="Memuat antrean pembayaran">
          {[1, 2].map((item) => (
            <div
              className="h-64 animate-pulse rounded-[1.5rem] bg-[#eae7df]"
              key={item}
            />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#d9d4c8] bg-white px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-[#17252d]">
            Tidak ada bukti yang menunggu
          </h2>
          <p className="mt-2 text-sm text-[#747b77]">
            Bukti transfer yang menunggu verifikasi akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {payments.map((payment) => (
            <article
              className="rounded-[1.5rem] border border-[#e9e5db] bg-white p-5 shadow-[0_12px_36px_rgba(27,37,40,0.04)] sm:p-7"
              key={payment.paymentCode}
            >
              <div className="flex flex-col justify-between gap-4 border-b border-[#eeece6] pb-5 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#858b85]">
                    Kode pembayaran
                  </p>
                  <p className="mt-2 font-mono text-sm font-semibold tracking-wide text-[#17252d]">
                    {payment.paymentCode}
                  </p>
                  <p className="mt-2 text-xs text-[#858b85]">
                    Booking {payment.booking.bookingCode}
                  </p>
                </div>
                <p className="font-serif text-2xl font-semibold text-[#17252d]">
                  {formatPrice(payment.amount)}
                </p>
              </div>

              <div className="grid gap-5 py-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-xs text-[#858b85]">Pemesan</p>
                  <p className="mt-1 text-sm font-semibold text-[#17252d]">
                    {payment.booking.guestName}
                  </p>
                  <p className="mt-1 break-all text-xs text-[#747b77]">
                    {payment.booking.guestEmail}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#858b85]">Kamar</p>
                  <p className="mt-1 text-sm font-semibold text-[#17252d]">
                    {payment.booking.roomType} · {payment.booking.roomNumber}
                  </p>
                  <p className="mt-1 text-xs text-[#747b77]">
                    {payment.booking.guestCount} tamu
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#858b85]">Tanggal menginap</p>
                  <p className="mt-1 text-sm font-medium text-[#17252d]">
                    {formatDate(payment.booking.checkIn)}
                  </p>
                  <p className="mt-1 text-xs text-[#747b77]">
                    sampai {formatDate(payment.booking.checkOut)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#eeece6] pt-5">
                <a
                  className="inline-flex h-10 items-center rounded-full border border-[#e5e1d8] px-4 text-xs font-semibold text-[#59635f] transition hover:border-[#c7a86a] hover:text-[#17252d]"
                  href={`/api/admin/payments/${payment.paymentCode}/proof`}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Unduh bukti transfer
                </a>
                {payment.createdAt && (
                  <p className="text-xs text-[#858b85]">
                    Dikirim{" "}
                    {new Intl.DateTimeFormat("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(payment.createdAt))}
                  </p>
                )}
              </div>

              <label className="mt-5 grid gap-2 text-xs font-semibold text-[#626c66]">
                Catatan penolakan
                <textarea
                  className="min-h-20 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 py-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                  maxLength={500}
                  onChange={(event) =>
                    setRejectionNotes((current) => ({
                      ...current,
                      [payment.paymentCode]: event.target.value,
                    }))
                  }
                  placeholder="Wajib diisi jika bukti ditolak"
                  value={rejectionNotes[payment.paymentCode] ?? ""}
                />
              </label>

              <div className="mt-5 flex flex-wrap justify-end gap-3">
                <button
                  className="inline-flex h-11 items-center justify-center rounded-full border border-[#d9c2bd] px-5 text-sm font-semibold text-[#9c3d32] transition hover:bg-[#fbefed] disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={busyPaymentCode !== null}
                  onClick={() => void reviewPayment(payment, "reject")}
                  type="button"
                >
                  {busyPaymentCode === payment.paymentCode
                    ? "Memproses..."
                    : "Tolak bukti"}
                </button>
                <button
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#17252d] px-5 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={busyPaymentCode !== null}
                  onClick={() => void reviewPayment(payment, "verify")}
                  type="button"
                >
                  {busyPaymentCode === payment.paymentCode
                    ? "Memproses..."
                    : "Verifikasi & tandai LUNAS"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Halaman antrean pembayaran"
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
