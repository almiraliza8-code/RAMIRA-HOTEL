"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

const paymentAccountSchema = z.object({
  bankName: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
});

const paymentDetailsSchema = z.object({
  bookingCode: z.string(),
  guestName: z.string(),
  guestCount: z.number(),
  checkIn: z.string(),
  checkOut: z.string(),
  totalNights: z.number(),
  totalPrice: z.number(),
  bookingStatus: z.string().nullable(),
  paymentStatus: z.string().nullable(),
  room: z.object({
    roomNumber: z.string(),
    type: z.string(),
  }),
  latestPayment: z
    .object({
      paymentCode: z.string(),
      method: z.string(),
      status: z.string().nullable(),
      proofSubmitted: z.boolean(),
      paymentDate: z.string().nullable(),
    })
    .nullable(),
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
      paidAt: z.string().nullable(),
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
      status: z.literal("valid"),
    })
    .nullable(),
  canPay: z.boolean(),
  paymentAccount: paymentAccountSchema.nullable(),
});

const lookupResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: paymentDetailsSchema.optional(),
});

const uploadResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      paymentCode: z.string(),
      status: z.string().nullable(),
    })
    .optional(),
});

type PaymentDetails = z.infer<typeof paymentDetailsSchema>;

async function lookupPaymentDetails(
  bookingCode: string,
  email: string
): Promise<PaymentDetails> {
  const response = await fetch("/api/payments/lookup", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ bookingCode, email }),
  });
  const payload: unknown = await response.json();
  const parsed = lookupResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new Error("Respons detail pembayaran tidak dapat diproses.");
  }
  if (!response.ok || !parsed.data.success || !parsed.data.data) {
    throw new Error(parsed.data.message ?? "Booking tidak dapat ditemukan.");
  }

  return parsed.data.data;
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
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function getPaymentStatusLabel(details: PaymentDetails) {
  if (details.paymentStatus === "paid") {
    return "Pembayaran terverifikasi";
  }
  if (details.paymentStatus === "refunded") {
    return "Pembayaran dikembalikan";
  }
  if (details.latestPayment?.proofSubmitted) {
    return "Menunggu verifikasi";
  }
  if (details.latestPayment?.status === "failed") {
    return "Bukti sebelumnya ditolak";
  }
  return "Belum dibayar";
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#17252d] text-sm font-bold text-[#d7bb82]">
        {number}
      </span>
      <div>
        <h2 className="font-serif text-xl font-semibold text-[#17252d] sm:text-2xl">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-6 text-[#747c79]">{description}</p>
      </div>
    </div>
  );
}

export default function PaymentCheckout({
  bookingCode,
}: {
  bookingCode: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [details, setDetails] = useState<PaymentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (
      !details?.latestPayment?.proofSubmitted ||
      details.paymentStatus !== "unpaid"
    ) {
      return;
    }

    let isActive = true;
    const refreshPaymentStatus = async () => {
      try {
        const latestDetails = await lookupPaymentDetails(bookingCode, email);
        if (isActive) {
          setDetails(latestDetails);
          setError(null);
        }
      } catch (refreshError) {
        if (isActive) {
          setError(
            refreshError instanceof Error
              ? `Status pembayaran belum dapat diperbarui: ${refreshError.message}`
              : "Status pembayaran belum dapat diperbarui."
          );
        }
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshPaymentStatus();
      }
    }, 10000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [
    bookingCode,
    details?.latestPayment?.proofSubmitted,
    details?.paymentStatus,
    email,
  ]);

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setDetails(null);
    setIsLookingUp(true);

    try {
      setDetails(await lookupPaymentDetails(bookingCode, email));
    } catch (lookupError) {
      setError(
        lookupError instanceof Error
          ? lookupError.message
          : "Terjadi kesalahan saat mencari booking."
      );
    } finally {
      setIsLookingUp(false);
    }
  }

  async function handleProofSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details?.canPay || !details.paymentAccount) {
      setError("Booking belum siap menerima bukti pembayaran.");
      return;
    }

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Pilih file bukti pembayaran terlebih dahulu.");
      return;
    }
    if (file.size < 1 || file.size > 5 * 1024 * 1024) {
      setError("Ukuran file bukti harus maksimal 5 MB.");
      return;
    }

    setError(null);
    setNotice(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.set("bookingCode", bookingCode);
      formData.set("email", email);
      formData.set("proof", file);

      const response = await fetch("/api/payments", {
        method: "POST",
        body: formData,
      });
      const payload: unknown = await response.json();
      const parsed = uploadResponseSchema.safeParse(payload);

      if (!parsed.success) {
        throw new Error("Respons unggahan bukti tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success || !parsed.data.data) {
        throw new Error(
          parsed.data.message ?? "Bukti pembayaran gagal dikirim."
        );
      }

      const payment = parsed.data.data;
      setDetails((current) =>
        current
          ? {
              ...current,
              canPay: false,
              latestPayment: {
                paymentCode: payment.paymentCode,
                method: "transfer",
                status: payment.status,
                proofSubmitted: true,
                paymentDate: null,
              },
            }
          : current
      );
      setNotice(
        parsed.data.message ??
          "Bukti pembayaran terkirim dan menunggu verifikasi tim RAMIRA."
      );
      setSelectedFileName("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Terjadi kesalahan saat mengirim bukti pembayaran."
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1040px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
      <article className="overflow-hidden rounded-[1.75rem] border border-[#e5e1d8] bg-white shadow-[0_24px_70px_rgba(27,37,40,0.07)] sm:rounded-[2rem]">
        <header className="px-6 py-12 text-center sm:px-12 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a17d40]">
            Langkah 2
          </p>
          <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight tracking-[-0.025em] text-[#17252d] sm:text-5xl">
            Pembayaran Reservasi
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#747c79] sm:text-base">
            Selesaikan pembayaran untuk mengonfirmasi masa inap Anda bersama
            RAMIRA.
          </p>
        </header>

        <section className="border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
          <SectionHeading
            number="00"
            title="Verifikasi Reservasi"
            description="Masukkan email yang digunakan saat memesan untuk melihat rincian dan instruksi pembayaran."
          />

          <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:p-5">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#8a918d]">
              Kode reservasi
            </p>
            <p className="mt-1 break-all font-mono text-sm font-semibold tracking-wide text-[#17252d] sm:text-base">
              {bookingCode}
            </p>
            <form
              className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
              onSubmit={handleLookup}
            >
              <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
                Email pemesan
                <input
                  autoComplete="email"
                  className="h-12 rounded-xl border border-[#e1ded6] bg-white px-3 text-sm font-normal text-[#17252d] outline-none transition focus:border-[#a17d40] focus:ring-2 focus:ring-[#a17d40]/20"
                  disabled={isLookingUp || isUploading}
                  maxLength={100}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setDetails(null);
                    setError(null);
                    setNotice(null);
                  }}
                  placeholder="nama@email.com"
                  required
                  type="email"
                  value={email}
                />
              </label>
              <button
                className="inline-flex h-12 items-center justify-center rounded-full bg-[#17252d] px-6 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isLookingUp || isUploading}
                type="submit"
              >
                {isLookingUp ? "Memeriksa..." : "Verifikasi reservasi"}
              </button>
            </form>
          </div>

          {error && (
            <p
              className="mt-4 rounded-xl bg-[#fbefed] px-4 py-3 text-sm leading-6 text-[#9c3d32]"
              role="alert"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              className="mt-4 rounded-xl border border-[#cbdcc9] bg-[#f0f6ef] px-4 py-3 text-sm leading-6 text-[#496d4d]"
              role="status"
            >
              {notice}
            </p>
          )}
        </section>

        {details ? (
          <>
            <section className="border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
              <SectionHeading
                number="01"
                title="Data Reservasi"
                description="Pastikan rincian berikut sesuai dengan reservasi Anda."
              />
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:col-span-2 sm:p-5">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                    Nama tamu
                  </dt>
                  <dd className="mt-1.5 font-semibold text-[#17252d]">
                    {details.guestName}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:p-5">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                    Kode reservasi
                  </dt>
                  <dd className="mt-1.5 break-all font-semibold text-[#17252d]">
                    {details.bookingCode}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:p-5">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                    Email
                  </dt>
                  <dd className="mt-1.5 break-all font-semibold text-[#17252d]">
                    {email}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:p-5">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                    Kamar
                  </dt>
                  <dd className="mt-1.5 font-semibold text-[#17252d]">
                    {details.room.type} · {details.room.roomNumber}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:p-5">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                    Tanggal menginap
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold leading-6 text-[#17252d]">
                    {formatDate(details.checkIn)} – {formatDate(details.checkOut)}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[#e4e9e8] bg-[#f7f8f6] p-4 sm:p-5">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                    Durasi dan tamu
                  </dt>
                  <dd className="mt-1.5 font-semibold text-[#17252d]">
                    {details.totalNights} malam · {details.guestCount} tamu
                  </dd>
                </div>
              </dl>
            </section>

            <section className="border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
              <SectionHeading
                number="02"
                title="Rincian Pembayaran"
                description="Transfer pembayaran ke rekening resmi RAMIRA, lalu unggah bukti transfer."
              />

              <div className="rounded-2xl bg-[#17252d] p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-7">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#d7bb82]">
                    Total pembayaran
                  </p>
                  <p className="mt-2 text-sm text-white/70">
                    {details.totalNights} malam · {details.room.type}
                  </p>
                </div>
                <div className="mt-3 sm:mt-0 sm:text-right">
                  <p className="font-serif text-3xl font-semibold tracking-tight text-[#e2bd72] sm:text-4xl">
                    {formatPrice(details.totalPrice)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-white/65">
                    {getPaymentStatusLabel(details)}
                  </p>
                </div>
              </div>

              {details.paymentStatus === "paid" ? (
                <p
                  className="mt-5 rounded-2xl border border-[#cbdcc9] bg-[#f0f6ef] p-4 text-sm leading-6 text-[#496d4d]"
                  role="status"
                >
                  Pembayaran sudah terverifikasi. Terima kasih telah memilih
                  RAMIRA.
                </p>
              ) : details.paymentStatus === "refunded" ? (
                <p
                  className="mt-5 rounded-2xl border border-[#eadfca] bg-[#faf6ec] p-4 text-sm leading-6 text-[#725b30]"
                  role="status"
                >
                  Pembayaran reservasi ini tercatat telah dikembalikan. Silakan
                  hubungi pihak hotel untuk informasi lebih lanjut.
                </p>
              ) : details.latestPayment?.proofSubmitted ? (
                <p
                  className="mt-5 rounded-2xl border border-[#cbdcc9] bg-[#f0f6ef] p-4 text-sm leading-6 text-[#496d4d]"
                  role="status"
                >
                  Bukti pembayaran telah diterima dan sedang menunggu verifikasi
                  tim RAMIRA. Setelah dinyatakan valid, status booking otomatis
                  menjadi LUNAS dan struk dapat dicetak dari halaman ini.
                </p>
              ) : details.canPay && !details.paymentAccount ? (
                <p
                  className="mt-5 rounded-2xl border border-[#eadfca] bg-[#faf6ec] p-4 text-sm leading-6 text-[#725b30]"
                  role="status"
                >
                  Informasi rekening transfer belum tersedia. Silakan hubungi
                  pihak hotel untuk melanjutkan pembayaran.
                </p>
              ) : details.canPay && details.paymentAccount ? (
                <>
                  <p className="mt-5 rounded-xl border border-[#ead9ae] bg-[#fbf6e9] px-4 py-3 text-sm leading-6 text-[#735b31]">
                    Transfer tepat sebesar{" "}
                    <strong>{formatPrice(details.totalPrice)}</strong> ke
                    rekening berikut. Setelah transfer, unggah bukti untuk
                    diverifikasi oleh tim RAMIRA.
                  </p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:p-5">
                      <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                        Bank tujuan
                      </p>
                      <p className="mt-2 font-semibold text-[#17252d]">
                        {details.paymentAccount.bankName}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:p-5">
                      <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                        Nama pemilik rekening
                      </p>
                      <p className="mt-2 font-semibold text-[#17252d]">
                        {details.paymentAccount.accountName}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#e5e1d8] bg-[#f7f6f2] p-4 sm:p-5">
                      <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8a918d]">
                        Nomor rekening
                      </p>
                      <p className="mt-2 break-all font-mono text-lg font-semibold tracking-wide text-[#17252d]">
                        {details.paymentAccount.accountNumber}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <p className="mt-5 rounded-2xl bg-[#f7f6f2] p-4 text-sm leading-6 text-[#68716c]">
                  Reservasi ini belum dapat menerima pembayaran. Silakan
                  hubungi pihak hotel jika Anda membutuhkan bantuan.
                </p>
              )}
            </section>

            {details.receipt && (
              <section className="payment-document-print border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
                <div className="mx-auto max-w-xl rounded-2xl border border-[#d9d4c8] bg-white p-6 sm:p-8">
                  <div className="text-center">
                    <p className="font-serif text-2xl font-semibold tracking-[0.12em] text-[#17252d]">
                      RAMIRA
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-[0.15em] text-[#858b85]">
                      Bukti pembayaran
                    </p>
                  </div>
                  <div className="my-6 border-t border-dashed border-[#d9d4c8]" />
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#858b85]">Kode struk</dt>
                      <dd className="mt-1 break-all font-mono font-semibold text-[#17252d]">
                        {details.receipt.receiptNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">Kode reservasi</dt>
                      <dd className="mt-1 break-all font-semibold text-[#17252d]">
                        {details.receipt.bookingCode}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">Nama tamu</dt>
                      <dd className="mt-1 font-semibold text-[#17252d]">
                        {details.receipt.guestName}
                      </dd>
                      <dt className="mt-2 text-xs text-[#858b85]">
                        Email pemesan
                      </dt>
                      <dd className="mt-1 break-all font-semibold text-[#17252d]">
                        {details.receipt.guestEmail}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">Kamar</dt>
                      <dd className="mt-1 font-semibold text-[#17252d]">
                        {details.receipt.roomType} ·{" "}
                        {details.receipt.roomNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">
                        Tanggal menginap
                      </dt>
                      <dd className="mt-1 font-semibold text-[#17252d]">
                        {formatDate(details.receipt.checkIn)} –{" "}
                        {formatDate(details.receipt.checkOut)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">
                        Durasi dan tamu
                      </dt>
                      <dd className="mt-1 font-semibold text-[#17252d]">
                        {details.receipt.totalNights} malam ·{" "}
                        {details.receipt.guestCount} tamu
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">Metode pembayaran</dt>
                      <dd className="mt-1 font-semibold capitalize text-[#17252d]">
                        {details.receipt.method}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#858b85]">Waktu pembayaran</dt>
                      <dd className="mt-1 font-semibold text-[#17252d]">
                        {details.receipt.paidAt
                          ? new Intl.DateTimeFormat("id-ID", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            }).format(new Date(details.receipt.paidAt))
                          : "Terverifikasi"}
                      </dd>
                    </div>
                  </dl>
                  <div className="my-6 border-t border-dashed border-[#d9d4c8]" />
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm font-semibold text-[#17252d]">
                      Total dibayar
                    </p>
                    <p className="font-serif text-xl font-semibold text-[#17252d]">
                      {formatPrice(details.receipt.amount)}
                    </p>
                  </div>
                  <p className="mt-5 text-center text-xs text-[#858b85]">
                    Pembayaran telah diterima dan diverifikasi.
                  </p>
                  <button
                    className="mt-6 w-full rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#263b44]"
                    onClick={() => window.print()}
                    type="button"
                  >
                    Cetak / Simpan struk & kartu hotel
                  </button>
                </div>
              </section>
            )}

            {details.hotelCard && (
              <section className="payment-document-print border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
                <div className="mx-auto max-w-xl overflow-hidden rounded-2xl bg-[#17252d] text-white shadow-[0_16px_40px_rgba(23,37,45,0.16)]">
                  <div className="flex items-start justify-between border-b border-white/15 px-6 py-5 sm:px-8">
                    <div>
                      <p className="font-serif text-xl tracking-[0.12em]">
                        RAMIRA
                      </p>
                      <p className="mt-1 text-[0.65rem] uppercase tracking-[0.18em] text-white/60">
                        Kartu tamu hotel
                      </p>
                    </div>
                    <span className="rounded-full bg-[#d7bb82] px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-[#17252d]">
                      Lunas
                    </span>
                  </div>
                  <div className="grid gap-6 px-6 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
                    <div>
                      <p className="text-xs text-white/60">Nama tamu</p>
                      <p className="mt-1 font-semibold">
                        {details.hotelCard.guestName}
                      </p>
                      <p className="mt-5 text-xs text-white/60">
                        Kode booking
                      </p>
                      <p className="mt-1 break-all font-mono text-sm">
                        {details.hotelCard.bookingCode}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/10 px-6 py-4 text-center">
                      <p className="text-[0.65rem] uppercase tracking-[0.14em] text-white/60">
                        Nomor kamar
                      </p>
                      <p className="mt-1 font-serif text-4xl font-semibold text-[#e2c992]">
                        {details.hotelCard.roomNumber}
                      </p>
                      <p className="mt-1 text-xs text-white/70">
                        {details.hotelCard.roomType}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 border-t border-white/15 px-6 py-5 text-sm sm:px-8">
                    <div>
                      <p className="text-xs text-white/60">Check-in</p>
                      <p className="mt-1 font-medium">
                        {formatDate(details.hotelCard.checkIn)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-white/60">Check-out</p>
                      <p className="mt-1 font-medium">
                        {formatDate(details.hotelCard.checkOut)}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-white/60">Jumlah tamu</p>
                      <p className="mt-1 font-medium">
                        {details.hotelCard.guestCount} tamu
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {details.canPay && details.paymentAccount && (
              <>
                <section className="border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
                  <SectionHeading
                    number="03"
                    title="Instruksi Pembayaran"
                    description="Ikuti langkah berikut setelah melakukan transfer."
                  />
                  <ol className="grid gap-3">
                    {[
                      {
                        title: "Lakukan pembayaran",
                        description: `Transfer sebesar ${formatPrice(details.totalPrice)} ke rekening RAMIRA yang tercantum di atas.`,
                      },
                      {
                        title: "Simpan bukti transfer",
                        description:
                          "Pastikan bukti pembayaran terlihat jelas dan dapat dibaca.",
                      },
                      {
                        title: "Unggah bukti pembayaran",
                        description:
                          "Kirim foto atau file bukti transfer melalui formulir di bawah.",
                      },
                    ].map((step, index) => (
                      <li
                        className="flex items-start gap-4 rounded-2xl border border-[#e5e9e8] p-4 sm:p-5"
                        key={step.title}
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d7ad50] text-sm font-bold text-white shadow-[0_4px_12px_rgba(161,125,64,0.2)]">
                          {index + 1}
                        </span>
                        <div>
                          <h3 className="text-sm font-semibold text-[#17252d]">
                            {step.title}
                          </h3>
                          <p className="mt-1 text-sm leading-6 text-[#747c79]">
                            {step.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="border-t border-[#e9e5db] px-6 py-8 sm:px-10 sm:py-9">
                  <SectionHeading
                    number="04"
                    title="Unggah Bukti Pembayaran"
                    description="Unggah bukti transfer Anda agar tim kami dapat memverifikasi pembayaran."
                  />
                  <form className="grid gap-5" onSubmit={handleProofSubmit}>
                    <label className="relative grid min-h-56 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-[#c9d2d0] bg-[#fafbf9] px-5 py-8 text-center transition hover:border-[#a17d40] hover:bg-[#fdfbf6]">
                      <input
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        disabled={isUploading || isLookingUp}
                        onChange={(event) => {
                          setSelectedFileName(
                            event.target.files?.[0]?.name ?? ""
                          );
                          setError(null);
                        }}
                        ref={fileInputRef}
                        required
                        type="file"
                      />
                      <span className="pointer-events-none grid justify-items-center">
                        <span className="grid h-14 w-14 place-items-center rounded-full bg-[#17252d] text-[#d7bb82]">
                          <svg
                            aria-hidden="true"
                            className="h-6 w-6"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <path
                              d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15.5v3A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5v-3"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.7"
                            />
                          </svg>
                        </span>
                        <span className="mt-4 font-serif text-lg font-semibold text-[#17252d]">
                          {selectedFileName || "Pilih bukti pembayaran"}
                        </span>
                        <span className="mt-1 text-sm text-[#858b85]">
                          JPG, PNG, WebP, atau PDF · Maksimal 5 MB
                        </span>
                        <span className="mt-4 rounded-full bg-[#d7ad50] px-5 py-2.5 text-xs font-bold text-white">
                          Pilih file
                        </span>
                      </span>
                    </label>
                    <button
                      className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#17252d] px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-[0_8px_20px_rgba(23,37,45,0.14)] transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"
                      disabled={isUploading || isLookingUp}
                      type="submit"
                    >
                      {isUploading
                        ? "Mengirim bukti..."
                        : "Kirim bukti pembayaran"}
                    </button>
                  </form>
                </section>
              </>
            )}
          </>
        ) : (
          <div className="border-t border-[#e9e5db] px-6 py-7 text-center sm:px-10">
            <p className="text-sm leading-6 text-[#747c79]">
              Detail reservasi, rekening transfer, dan formulir bukti pembayaran
              akan ditampilkan setelah email Anda terverifikasi.
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
