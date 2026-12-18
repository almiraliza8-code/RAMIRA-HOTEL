import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CustomerFooter, CustomerHeader } from "@/components/site/customer-chrome";
import RoomCatalog from "@/components/rooms/room-catalog";
import type { Room } from "@/modules/rooms/rooms.types";
import { getAllRooms } from "@/services/rooms.service";

export const metadata: Metadata = {
  title: "Guest / Tamu | RAMIRA",
  description: "Jelajahi kamar dan mulai rencanakan pengalaman menginap di RAMIRA.",
};

async function GuestRoomCatalog() {
  await connection();

  let rooms: Room[];
  try {
    rooms = await getAllRooms();
  } catch (error) {
    console.error("Load guest room catalog error:", error);

    return (
      <p
        className="rounded-3xl border border-[#e5ded0] bg-white p-8 text-center text-sm text-[#59635f]"
        role="alert"
      >
        Katalog kamar belum dapat dimuat. Silakan coba kembali beberapa saat
        lagi.
      </p>
    );
  }

  if (rooms.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#d9d4c9] bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-2xl text-[#17252d]">
          Kamar belum tersedia
        </h2>
        <p className="mt-2 text-sm text-[#737a75]">
          Silakan kembali lagi untuk melihat pilihan kamar RAMIRA.
        </p>
      </div>
    );
  }

  return <RoomCatalog rooms={rooms} />;
}

function GuestRoomCatalogSkeleton() {
  return (
    <div
      aria-label="Memuat pilihan kamar"
      className="h-96 animate-pulse rounded-3xl bg-[#eae7df]"
    />
  );
}

export default function GuestPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <CustomerHeader
        actionLabel="Lihat kamar"
        actionHref="/rooms"
        mobileActionLabel="Kamar"
      />

      <section className="bg-[#17252d] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-5 py-14 sm:px-8 sm:py-20 lg:flex-row lg:items-end lg:justify-between lg:px-14">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e2c992]">
              Portal Guest / Tamu
            </p>
            <h1 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              Temukan kamar untuk perjalanan Anda.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70">
              Jelajahi pilihan kamar RAMIRA, bandingkan fasilitas dan harga,
              lalu lanjutkan ke detail kamar untuk membuat reservasi.
            </p>
          </div>
          <Link
            className="inline-flex h-12 w-fit items-center rounded-full bg-[#c7a86a] px-6 text-sm font-semibold text-[#17252d] transition hover:bg-[#d7bb82]"
            href="/rooms"
          >
            Lihat katalog kamar
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-14">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b783e]">
            Pilihan RAMIRA
          </p>
          <h2 className="mt-3 font-serif text-3xl text-[#17252d] sm:text-4xl">
            Kamar untuk Anda
          </h2>
        </div>
        <Suspense fallback={<GuestRoomCatalogSkeleton />}>
          <GuestRoomCatalog />
        </Suspense>
      </section>
      <CustomerFooter />
    </main>
  );
}
