"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getRoomTypeImage } from "@/modules/rooms/room-images";
import type { Room } from "@/modules/rooms/rooms.types";

type RoomSort = "room-number" | "price-low" | "price-high" | "capacity";

const inputClass =
  "h-12 w-full rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-4 text-sm font-normal text-[#17252d] outline-none transition placeholder:text-[#a3a59f] focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20";

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function RoomCard({ room }: { room: Room }) {
  const statusLabel =
    room.status === "available"
      ? "Tersedia"
      : room.status === "maintenance"
        ? "Dalam perawatan"
        : "Tidak tersedia";
  const isAvailable = room.status === "available";
  const image = getRoomTypeImage(room.room_type);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-[#e9e5db] bg-white shadow-[0_12px_40px_rgba(27,37,40,0.05)] transition duration-300 hover:-translate-y-1 hover:border-[#d7c7a6] hover:shadow-[0_22px_55px_rgba(27,37,40,0.12)]">
      <div
        aria-label={`${room.room_type ?? "Kamar RAMIRA"} - foto kamar`}
        className="relative h-64 overflow-hidden bg-[#eae7df] sm:h-60"
        role="img"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-105"
          style={{ backgroundImage: `url("${image}")` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#10191f]/80 via-[#10191f]/5 to-[#10191f]/20" />
        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/30 bg-[#17252d]/55 px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            {room.room_type ?? "Kamar pilihan"}
          </span>
          <span
            className={`rounded-full px-3 py-1.5 text-[0.65rem] font-semibold ${
              isAvailable
                ? "bg-[#edf4ed] text-[#496d4d]"
                : room.status === "maintenance"
                  ? "bg-[#faf3e6] text-[#846737]"
                  : "bg-white/90 text-[#626c66]"
            }`}
          >
            {statusLabel}
          </span>
        </div>
        <div className="absolute inset-x-5 bottom-5 text-white">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-white/75">
            Harga per malam
          </p>
          <p className="mt-1 font-serif text-2xl font-semibold tracking-tight sm:text-[1.7rem]">
            {formatPrice(room.price)}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[#9b783e]">
            Kamar {room.room_number}
          </p>
          <h2 className="mt-1.5 font-serif text-2xl leading-tight text-[#17252d]">
            {room.room_type ?? "Kamar RAMIRA"}
          </h2>
        </div>
        <p className="mt-3 line-clamp-2 min-h-12 text-sm leading-6 text-[#747b77]">
          {room.description || "Ruang nyaman untuk menemani perjalanan Anda."}
        </p>
        <div className="mt-4 flex items-center gap-2 border-y border-[#eeece6] py-3.5 text-sm text-[#59635f]">
          <svg
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[#9b783e]"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle cx="9" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M3.5 19c.4-3 2.4-4.5 5.5-4.5s5.1 1.5 5.5 4.5M16 5.2a3.2 3.2 0 0 1 0 6.1m1.3 3.2c1.9.7 3 2.2 3.2 4.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
          </svg>
          <span>Hingga {room.capacity} tamu</span>
        </div>
        {room.facilities.length > 0 && (
          <ul
            aria-label="Fasilitas kamar"
            className="mt-4 flex min-h-8 flex-wrap gap-2"
          >
            {room.facilities.slice(0, 3).map((facility) => (
              <li
                className="rounded-full bg-[#f5f2ea] px-3 py-1.5 text-[0.65rem] font-medium text-[#74603e]"
                key={facility}
              >
                {facility}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#d6c6a5] px-3 text-xs font-semibold text-[#725a31] transition hover:bg-[#f7f3e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50] sm:text-sm"
            href={`/rooms/${room.id}`}
          >
            Lihat detail
          </Link>
          {isAvailable ? (
            <Link
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#17252d] px-3 text-xs font-semibold text-white transition hover:bg-[#263b44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50] sm:text-sm"
              href={`/rooms/${room.id}#booking`}
            >
              Pesan kamar
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#aeb4b1] px-3 text-center text-xs font-semibold text-white sm:text-sm"
            >
              Tidak tersedia
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function RoomCatalog({ rooms }: { rooms: Room[] }) {
  const [search, setSearch] = useState("");
  const [roomType, setRoomType] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<RoomSort>("price-low");
  const minimumPrice = minPrice === "" ? null : Number(minPrice);
  const maximumPrice = maxPrice === "" ? null : Number(maxPrice);
  const hasInvalidPriceRange =
    (minimumPrice !== null &&
      (!Number.isFinite(minimumPrice) || minimumPrice < 0)) ||
    (maximumPrice !== null &&
      (!Number.isFinite(maximumPrice) || maximumPrice < 0)) ||
    (minimumPrice !== null &&
      maximumPrice !== null &&
      minimumPrice > maximumPrice);

  const roomTypes = useMemo(
    () =>
      Array.from(
        new Set(
          rooms
            .map((room) => room.room_type)
            .filter((type): type is string => Boolean(type))
        )
      ).sort((first, second) => first.localeCompare(second)),
    [rooms]
  );

  const filteredRooms = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
    if (hasInvalidPriceRange) {
      return [];
    }

    return rooms
      .filter((room) => {
        const searchableText = [
          room.room_number,
          room.room_type ?? "",
          room.description ?? "",
          ...room.facilities,
        ]
          .join(" ")
          .toLocaleLowerCase("id-ID");

        return (
          (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
          (roomType === "all" || room.room_type === roomType) &&
          (minimumPrice === null || room.price >= minimumPrice) &&
          (maximumPrice === null || room.price <= maximumPrice)
        );
      })
      .sort((first, second) => {
        if (sort === "price-low") {
          return first.price - second.price;
        }
        if (sort === "price-high") {
          return second.price - first.price;
        }
        if (sort === "capacity") {
          return second.capacity - first.capacity;
        }
        return first.room_number.localeCompare(second.room_number, "id", {
          numeric: true,
        });
      });
  }, [
    hasInvalidPriceRange,
    maximumPrice,
    minimumPrice,
    roomType,
    rooms,
    search,
    sort,
  ]);

  function resetFilters() {
    setSearch("");
    setRoomType("all");
    setMinPrice("");
    setMaxPrice("");
    setSort("price-low");
  }

  const hasActiveFilters =
    Boolean(search.trim() || minPrice || maxPrice) ||
    roomType !== "all" ||
    sort !== "price-low";

  return (
    <div>
      <section
        aria-label="Pencarian dan filter kamar"
        className="rounded-[1.75rem] border border-[#e9e5db] bg-white p-5 shadow-[0_18px_52px_rgba(27,37,40,0.07)] sm:p-7"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#9b783e]">
              Sesuaikan pilihan
            </p>
            <h2 className="mt-1.5 font-serif text-2xl text-[#17252d] sm:text-3xl">
              Temukan kamar yang cocok
            </h2>
          </div>
          <p className="text-sm text-[#747b77]">
            {rooms.length} pilihan kamar di katalog
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <label className="flex flex-col gap-2 text-xs font-semibold text-[#626c66] sm:col-span-2 xl:col-span-2">
            Cari kamar
            <span className="relative">
              <svg
                aria-hidden="true"
                className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b783e]"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.6" />
                <path
                  d="m15.5 15.5 4 4"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.6"
                />
              </svg>
              <input
                aria-label="Cari tipe, nomor, atau fasilitas kamar"
                className={`${inputClass} pl-11`}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Contoh: Deluxe, 201, Wi-Fi"
                type="search"
                value={search}
              />
            </span>
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[#626c66]">
            Tipe kamar
            <select
              className={inputClass}
              onChange={(event) => setRoomType(event.target.value)}
              value={roomType}
            >
              <option value="all">Semua tipe</option>
              {roomTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[#626c66]">
            Urutkan
            <select
              className={inputClass}
              onChange={(event) => {
                const value = event.target.value;
                if (
                  value === "price-low" ||
                  value === "price-high" ||
                  value === "capacity" ||
                  value === "room-number"
                ) {
                  setSort(value);
                }
              }}
              value={sort}
            >
              <option value="price-low">Harga terendah</option>
              <option value="price-high">Harga tertinggi</option>
              <option value="capacity">Kapasitas terbesar</option>
              <option value="room-number">Nomor kamar</option>
            </select>
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[#626c66]">
            Harga minimum
            <input
              className={inputClass}
              min="0"
              onChange={(event) => setMinPrice(event.target.value)}
              placeholder="Rp 0"
              type="number"
              value={minPrice}
            />
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[#626c66]">
            Harga maksimum
            <input
              className={inputClass}
              min="0"
              onChange={(event) => setMaxPrice(event.target.value)}
              placeholder="Tanpa batas"
              type="number"
              value={maxPrice}
            />
          </label>
        </div>

        <div className="mt-5 flex flex-col gap-2 rounded-2xl border border-[#eee8da] bg-[#fbf8f0] px-4 py-3.5 text-xs leading-5 text-[#735b31] sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p>
            Status kamar menunjukkan kondisi operasional. Ketersediaan untuk
            tanggal menginap akan dicek saat Anda mencari tanggal.
          </p>
          <Link
            className="inline-flex min-h-9 shrink-0 items-center font-semibold text-[#725a31] underline decoration-[#d9c7a2] underline-offset-4 transition hover:text-[#4f3c1e]"
            href="/#booking-search"
          >
            Cek tanggal
          </Link>
        </div>
      </section>

      <div
        aria-live="polite"
        className="mb-5 mt-9 flex flex-wrap items-end justify-between gap-3"
      >
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
            Katalog RAMIRA
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[#17252d] sm:text-3xl">
            {hasInvalidPriceRange
              ? "Periksa rentang harga"
              : `${filteredRooms.length} pilihan kamar`}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-[#858b85]">
            {filteredRooms.length} dari {rooms.length} kamar
          </p>
          {hasActiveFilters && (
            <button
              className="rounded-full border border-[#e2d7c1] px-4 py-2 text-xs font-semibold text-[#725a31] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50]"
              onClick={resetFilters}
              type="button"
            >
              Reset filter
            </button>
          )}
        </div>
      </div>

      {hasInvalidPriceRange ? (
        <div
          className="rounded-3xl border border-[#ead9ae] bg-[#fbf6e9] px-6 py-12 text-center"
          role="alert"
        >
          <p className="font-serif text-2xl text-[#17252d]">
            Rentang harga belum sesuai
          </p>
          <p className="mt-2 text-sm text-[#735b31]">
            Harga minimum harus kurang dari atau sama dengan harga maksimum.
          </p>
          <button
            className="mt-5 rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#263b44]"
            onClick={resetFilters}
            type="button"
          >
            Atur ulang filter
          </button>
        </div>
      ) : filteredRooms.length > 0 ? (
        <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6">
          {filteredRooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-[#d9d4c9] bg-white px-6 py-16 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#f1eee6] text-[#9b783e]">
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="M3.5 12.5 12 5l8.5 7.5M5.5 11v8h13v-8M9 19v-5h6v5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </span>
          <p className="mt-4 font-serif text-2xl text-[#17252d]">
            Kamar belum ditemukan
          </p>
          <p className="mt-2 text-sm text-[#737a75]">
            Coba ubah kata pencarian atau filter untuk melihat pilihan lain.
          </p>
          <button
            className="mt-5 rounded-full bg-[#17252d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#263b44]"
            onClick={resetFilters}
            type="button"
          >
            Tampilkan semua kamar
          </button>
        </div>
      )}
    </div>
  );
}
