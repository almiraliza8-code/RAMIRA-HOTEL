"use client";

import Link from "next/link";
import { startTransition, useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { getTodayDateOnly } from "@/lib/date-only";

const bookingResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      bookingCode: z.string(),
      totalNights: z.number(),
      totalPrice: z.number(),
      bookingStatus: z.string().nullable(),
      paymentStatus: z.string().nullable(),
    })
    .optional(),
});

type BookingConfirmation = NonNullable<
  z.infer<typeof bookingResponseSchema>["data"]
>;

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function RoomBookingForm({
  roomId,
  capacity,
  initialCheckIn = "",
  initialCheckOut = "",
  initialGuests = "1",
}: {
  roomId: number;
  capacity: number;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: string;
}) {
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [today, setToday] = useState("");
  const initialGuestCount = Number(initialGuests);
  const [guests, setGuests] = useState(
    Number.isSafeInteger(initialGuestCount) &&
      initialGuestCount >= 1 &&
      initialGuestCount <= capacity
      ? String(initialGuestCount)
      : "1"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<BookingConfirmation | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    startTransition(() => {
      setToday(getTodayDateOnly());
    });
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setConfirmation(null);

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("Tanggal check-out harus setelah tanggal check-in.");
      return;
    }

    if (checkIn < getTodayDateOnly()) {
      setError("Tanggal check-in tidak boleh berada di masa lalu.");
      return;
    }

    const guestCount = Number(guests);
    if (!Number.isSafeInteger(guestCount) || guestCount < 1 || guestCount > capacity) {
      setError(`Jumlah tamu harus antara 1 dan ${capacity}.`);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          roomId,
          checkIn,
          checkOut,
          guests: guestCount,
          notes,
        }),
      });
      const payload: unknown = await response.json();
      const parsed = bookingResponseSchema.safeParse(payload);

      if (!parsed.success) {
        throw new Error("Respons pemesanan tidak dapat diproses.");
      }

      if (!response.ok || !parsed.data.success || !parsed.data.data) {
        throw new Error(parsed.data.message ?? "Pemesanan gagal dibuat.");
      }

      setConfirmation(parsed.data.data);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Terjadi kesalahan saat membuat pemesanan."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="rounded-[1.6rem] border border-[#e9e5db] bg-white p-5 shadow-[0_16px_50px_rgba(27,37,40,0.07)] sm:p-7">
      {confirmation && (
        <div
          aria-live="polite"
          className="mb-6 rounded-2xl border border-[#cbdcc9] bg-[#f0f6ef] p-5"
          role="status"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#527054]">
            Booking berhasil dibuat
          </p>
          <h3 className="mt-2 font-serif text-2xl text-[#17252d]">
            Simpan kode booking Anda
          </h3>
          <p className="mt-3 rounded-xl bg-white px-4 py-3 font-mono text-lg font-semibold tracking-wider text-[#17252d]">
            {confirmation.bookingCode}
          </p>
          <div className="mt-4 flex justify-between gap-4 text-sm text-[#59635f]">
            <span>
              {confirmation.totalNights} malam
            </span>
            <span className="font-semibold text-[#17252d]">
              {formatPrice(confirmation.totalPrice)}
            </span>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#68716c]">
            Status booking: {confirmation.bookingStatus ?? "pending"} ·
            Pembayaran: {confirmation.paymentStatus ?? "unpaid"}
          </p>
          {confirmation.paymentStatus === "unpaid" && (
            <Link
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#a17d40] px-5 text-sm font-semibold text-white transition hover:bg-[#896a36]"
              href={`/payment/${confirmation.bookingCode}`}
            >
              Lanjutkan pembayaran
            </Link>
          )}
        </div>
      )}

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
          Reservasi kamar
        </p>
        <h2 className="mt-2 font-serif text-2xl text-[#17252d]">
          Rencanakan menginap Anda
        </h2>
        <p className="mt-2 text-sm text-[#747b77]">
          Harga akhir dihitung otomatis berdasarkan tanggal menginap.
        </p>
      </div>

      <form className="grid gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
            Check-in
            <input
              className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
              min={today || undefined}
              onChange={(event) => setCheckIn(event.target.value)}
              required
              type="date"
              value={checkIn}
            />
          </label>
          <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
            Check-out
            <input
              className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
              min={checkIn || today || undefined}
              onChange={(event) => setCheckOut(event.target.value)}
              required
              type="date"
              value={checkOut}
            />
          </label>
        </div>
        <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
          Jumlah tamu
          <input
            className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
            max={capacity}
            min="1"
            onChange={(event) => setGuests(event.target.value)}
            required
            type="number"
            value={guests}
          />
        </label>
        <div className="border-t border-[#eeece6] pt-4">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#858b85]">
            Data pemesan
          </p>
          <div className="grid gap-4">
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Nama lengkap
              <input
                autoComplete="name"
                className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                maxLength={100}
                onChange={(event) => setFullName(event.target.value)}
                required
                value={fullName}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Email
              <input
                autoComplete="email"
                className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                maxLength={100}
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Nomor WhatsApp
              <input
                autoComplete="tel"
                className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                maxLength={20}
                onChange={(event) => setPhone(event.target.value)}
                required
                type="tel"
                value={phone}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Catatan <span className="font-normal text-[#8a8e88]">(opsional)</span>
              <textarea
                className="min-h-24 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 py-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                maxLength={2000}
                onChange={(event) => setNotes(event.target.value)}
                value={notes}
              />
            </label>
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]" role="alert">
            {error}
          </p>
        )}

        <button
          className="inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#17252d] px-5 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Memproses pemesanan..." : "Pesan kamar"}
        </button>
        <p className="text-center text-xs leading-5 text-[#8a8e88]">
          Ketersediaan kamar akan diperiksa kembali sebelum booking dibuat.
        </p>
      </form>
    </div>
  );
}
