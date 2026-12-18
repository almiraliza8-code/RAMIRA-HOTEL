import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CustomerFooter, CustomerHeader } from "@/components/site/customer-chrome";
import RoomCatalog from "@/components/rooms/room-catalog";
import type { Room } from "@/modules/rooms/rooms.types";
import { getAllRooms } from "@/services/rooms.service";

export const metadata: Metadata = {
  title: "Kamar RAMIRA | Pilihan Kamar",
  description:
    "Jelajahi pilihan kamar RAMIRA, bandingkan tipe dan harga, lalu cari tanggal menginap yang sesuai.",
};

async function RoomCatalogData() {
  await connection();

  let rooms: Room[];
  try {
    rooms = await getAllRooms();
  } catch (error) {
    console.error("Load room catalog error:", error);

    return (
      <div
        className="rounded-3xl border border-[#e5ded0] bg-white p-8 text-center text-[#59635f]"
        role="alert"
      >
        Katalog kamar belum dapat dimuat. Silakan coba kembali beberapa saat
        lagi.
      </div>
    );
  }

  if (rooms.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#d9d4c9] bg-white px-6 py-16 text-center">
        <p className="font-serif text-2xl text-[#17252d]">
          Katalog kamar masih kosong
        </p>
        <p className="mt-2 text-sm text-[#737a75]">
          Pilihan kamar akan muncul di sini setelah tersedia.
        </p>
      </div>
    );
  }

  return <RoomCatalog rooms={rooms} />;
}

function RoomCatalogSkeleton() {
  return (
    <div
      aria-label="Memuat katalog kamar"
      className="h-96 animate-pulse rounded-3xl bg-[#eae7df]"
    />
  );
}

export default function RoomsPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <CustomerHeader actionLabel="Cari tanggal" mobileActionLabel="Cari" />

      <section className="relative isolate overflow-hidden bg-[#17252d] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_40%,rgba(199,168,106,0.12),transparent_38%)]"
        />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_0.92fr] lg:gap-16 lg:px-14 lg:py-20">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#e2c992]">
              <span className="h-px w-8 bg-[#c7a86a]" />
              Koleksi kamar RAMIRA
            </p>
            <h1 className="mt-5 font-serif text-4xl leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl">
              Temukan ruang untuk perjalanan Anda berikutnya.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
              Bandingkan tipe kamar, fasilitas, kapasitas, dan harga. Pilih
              ruang yang terasa tepat, lalu tentukan tanggal menginap Anda.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#d7bb82] px-6 text-sm font-semibold text-[#17252d] transition hover:bg-[#e2c992] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                href="#room-list"
              >
                Jelajahi kamar
                <svg
                  aria-hidden="true"
                  className="ml-2 h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M5 12h14m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.6"
                  />
                </svg>
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-6 text-sm font-medium text-white/85 transition hover:border-white/55 hover:text-white"
                href="/#booking-search"
              >
                Cek tanggal menginap
              </Link>
            </div>
          </div>

          <div className="relative h-64 overflow-hidden rounded-[1.75rem] border border-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.26)] sm:h-80 lg:h-[390px]">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center transition duration-700 hover:scale-[1.03]"
              style={{
                backgroundImage: "url('/images/rooms/deluxe.jpg')",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#10191f]/80 via-transparent to-[#10191f]/10" />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#e2c992]">
                RAMIRA · STAY, THOUGHTFULLY
              </p>
              <p className="mt-2 max-w-sm font-serif text-2xl leading-tight text-white sm:text-3xl">
                Ruang nyaman untuk jeda yang berarti.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-14"
        id="room-list"
      >
        <Suspense fallback={<RoomCatalogSkeleton />}>
          <RoomCatalogData />
        </Suspense>
      </section>

      <CustomerFooter />
    </main>
  );
}
