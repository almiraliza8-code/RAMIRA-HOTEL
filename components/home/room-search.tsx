"use client";

import { useState, type FormEvent } from "react";
import { startTransition, useEffect } from "react";
import Link from "next/link";
import { z } from "zod";
import { getTodayDateOnly } from "@/lib/date-only";
import { getRoomTypeImage } from "@/modules/rooms/room-images";
import type { Room } from "@/modules/rooms/rooms.types";

const roomSchema = z.object({
  id: z.number().int(),
  room_number: z.string(),
  room_type_id: z.number().int().nullable(),
  room_type: z.string().nullable().optional(),
  price: z.number(),
  capacity: z.number().int(),
  description: z.string().nullable(),
  status: z.enum(["available", "occupied", "maintenance"]).nullable(),
  facilities: z.array(z.string()),
});

const availabilityResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.array(roomSchema).optional(),
});

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M20 10.2c0 6.3-8 11-8 11s-8-4.7-8-11a8 8 0 1 1 16 0Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function RoomResult({
  room,
  checkIn,
  checkOut,
  guests,
}: {
  room: Room;
  checkIn: string;
  checkOut: string;
  guests: string;
}) {
  const image = getRoomTypeImage(room.room_type);
  const search = new URLSearchParams({ checkIn, checkOut, guests });

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e9e5db] bg-white transition hover:border-[#d3c39f] hover:shadow-[0_14px_36px_rgba(27,37,40,0.08)] sm:flex-row">
      <div
        aria-hidden="true"
        className="h-48 shrink-0 bg-cover bg-center transition duration-500 group-hover:scale-[1.02] sm:h-auto sm:w-56"
        style={{ backgroundImage: `url("${image}")` }}
      />
      <div className="flex flex-1 flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
            Kamar {room.room_number}
          </p>
          <h3 className="mt-2 font-serif text-2xl text-[#17252d]">
            {room.room_type ?? "Kamar pilihan"}
          </h3>
          <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-6 text-[#737a75]">
            {room.description || `Kapasitas hingga ${room.capacity} tamu.`}
          </p>
          <p className="mt-3 text-xs text-[#737a75]">
            Kapasitas hingga {room.capacity} tamu
          </p>
          {room.facilities.length > 0 && (
            <p className="mt-2 line-clamp-1 text-xs text-[#8a6e3d]">
              {room.facilities.slice(0, 3).join(" · ")}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[#eeece6] pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
          <p className="sm:text-right">
            <span className="block text-xs text-[#8a8e88]">Harga per malam</span>
            <span className="mt-1 block font-semibold text-[#17252d]">
              {formatPrice(room.price)}
            </span>
          </p>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#17252d] px-5 text-xs font-semibold text-white transition hover:bg-[#263b44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50]"
            href={`/rooms/${room.id}?${search.toString()}#booking`}
          >
            Pilih kamar
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function RoomSearch() {
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [today, setToday] = useState("");
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    startTransition(() => {
      setToday(getTodayDateOnly());
    });
  }, []);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setRooms(null);

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("Pilih tanggal check-in dan check-out yang valid.");
      return;
    }

    if (checkIn < getTodayDateOnly()) {
      setError("Tanggal check-in tidak boleh berada di masa lalu.");
      return;
    }

    const guestCount = Number(guests);
    if (!Number.isSafeInteger(guestCount) || guestCount < 1) {
      setError("Jumlah tamu minimal 1 orang.");
      return;
    }

    setIsLoading(true);
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guestCount),
    });

    try {
      const response = await fetch(
        `/api/rooms/availability?${params.toString()}`,
        { cache: "no-store" }
      );
      const payload: unknown = await response.json();
      const parsed = availabilityResponseSchema.safeParse(payload);

      if (!parsed.success) {
        throw new Error("Respons pencarian kamar tidak dapat diproses.");
      }

      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Pencarian kamar gagal.");
      }

      setRooms(parsed.data.data ?? []);
    } catch (searchError) {
      setError(
        searchError instanceof Error
          ? searchError.message
          : "Terjadi kesalahan saat mencari kamar."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-label="Cari kamar berdasarkan tanggal"
      className="relative z-10 mx-auto -mt-24 max-w-[1440px] px-5 sm:-mt-28 sm:px-8 lg:px-14"
      id="booking-search"
    >
      <form
        className="grid gap-3 rounded-[1.5rem] border border-[#eeece5] bg-white p-4 shadow-[0_22px_60px_rgba(28,38,38,0.13)] sm:p-5 lg:grid-cols-[1.05fr_1.05fr_0.85fr_auto] lg:items-end lg:gap-0 lg:p-3"
        onSubmit={handleSearch}
      >
        <label className="flex min-h-[72px] items-center gap-3 rounded-xl px-3 transition hover:bg-[#f8f7f3] focus-within:ring-2 focus-within:ring-[#c7a86a] lg:px-5">
          <span className="text-[#b18d50]">
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <rect height="16" rx="2.5" stroke="currentColor" strokeWidth="1.5" width="17" x="3.5" y="5" />
              <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[#888c86]">
              Check-in
            </span>
            <input
              aria-label="Tanggal check-in"
              className="w-full border-0 bg-transparent p-0 text-sm text-[#17252d] outline-none focus:ring-0"
              min={today || undefined}
              onChange={(event) => setCheckIn(event.target.value)}
              required
              type="date"
              value={checkIn}
            />
          </span>
        </label>
        <label className="flex min-h-[72px] items-center gap-3 rounded-xl border-t border-[#eeece5] px-3 transition hover:bg-[#f8f7f3] focus-within:ring-2 focus-within:ring-[#c7a86a] lg:border-l lg:border-t-0 lg:px-5">
          <span className="text-[#b18d50]">
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <rect height="16" rx="2.5" stroke="currentColor" strokeWidth="1.5" width="17" x="3.5" y="5" />
              <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[#888c86]">
              Check-out
            </span>
            <input
              aria-label="Tanggal check-out"
              className="w-full border-0 bg-transparent p-0 text-sm text-[#17252d] outline-none focus:ring-0"
              min={checkIn || today || undefined}
              onChange={(event) => setCheckOut(event.target.value)}
              required
              type="date"
              value={checkOut}
            />
          </span>
        </label>
        <label className="flex min-h-[72px] items-center gap-3 rounded-xl border-t border-[#eeece5] px-3 transition hover:bg-[#f8f7f3] focus-within:ring-2 focus-within:ring-[#c7a86a] lg:border-l lg:border-t-0 lg:px-5">
          <span className="text-[#b18d50]">
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <circle cx="9" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3.5 19c.4-3 2.4-4.5 5.5-4.5s5.1 1.5 5.5 4.5M16 5.2a3.2 3.2 0 0 1 0 6.1m1.3 3.2c1.9.7 3 2.2 3.2 4.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-[#888c86]">
              Tamu
            </span>
            <input
              aria-label="Jumlah tamu"
              className="w-full border-0 bg-transparent p-0 text-sm text-[#17252d] outline-none focus:ring-0"
              max="12"
              min="1"
              onChange={(event) => setGuests(event.target.value)}
              required
              type="number"
              value={guests}
            />
          </span>
        </label>
        <button
          className="inline-flex h-[60px] items-center justify-center gap-3 rounded-xl bg-[#17252d] px-7 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-65 lg:m-1.5 lg:min-w-48"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
              Mencari...
            </>
          ) : (
            <>
              <SearchIcon /> Cari kamar
            </>
          )}
        </button>
      </form>

      {(isLoading || error || rooms !== null) && (
        <div
          aria-live="polite"
          className="mt-5 rounded-[1.5rem] border border-[#e8e4da] bg-white p-5 shadow-[0_12px_36px_rgba(28,38,38,0.06)] sm:p-7"
        >
          {isLoading && (
            <p className="text-sm text-[#737a75]">Memeriksa ketersediaan kamar...</p>
          )}
          {error && (
            <p className="text-sm text-[#9c3d32]" role="alert">
              {error}
            </p>
          )}
          {!isLoading && rooms?.length === 0 && (
            <div className="py-3 text-center">
              <h3 className="font-serif text-2xl text-[#17252d]">
                Belum ada kamar yang cocok
              </h3>
              <p className="mt-2 text-sm text-[#737a75]">
                Coba ubah tanggal atau jumlah tamu Anda.
              </p>
            </div>
          )}
          {!isLoading && rooms && rooms.length > 0 && (
            <div>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
                    Hasil pencarian
                  </p>
                  <h3 className="mt-1 font-serif text-2xl text-[#17252d]">
                    {rooms.length} kamar tersedia
                  </h3>
                </div>
                <p className="text-xs text-[#737a75]">
                  {checkIn} — {checkOut} · {guests} tamu
                </p>
              </div>
              <div className="grid gap-3">
                {rooms.map((room) => (
                  <RoomResult
                    checkIn={checkIn}
                    checkOut={checkOut}
                    guests={guests}
                    key={room.id}
                    room={room}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
