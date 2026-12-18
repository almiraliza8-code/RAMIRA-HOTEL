import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import RoomBookingForm from "@/components/rooms/room-booking-form";
import { CustomerFooter, CustomerHeader } from "@/components/site/customer-chrome";
import { getRoomTypeImage } from "@/modules/rooms/room-images";
import type { Room } from "@/modules/rooms/rooms.types";
import { getRoomById } from "@/services/rooms.service";

export const metadata: Metadata = {
  title: "Detail Kamar RAMIRA",
  description:
    "Lihat detail kamar RAMIRA, harga, kapasitas, dan pesan kamar berdasarkan tanggal menginap.",
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function RoomPageSkeleton() {
  return (
    <main className="min-h-screen bg-[#f7f6f2]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-14">
        <div className="h-[420px] animate-pulse rounded-[2rem] bg-[#eae7df]" />
      </div>
    </main>
  );
}

async function RoomDetails({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{
    checkIn?: string | string[];
    checkOut?: string | string[];
    guests?: string | string[];
  }>;
}) {
  const [{ roomId }, search] = await Promise.all([params, searchParams]);
  if (!/^[1-9]\d*$/.test(roomId)) {
    notFound();
  }

  const initialCheckIn =
    typeof search.checkIn === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(search.checkIn)
      ? search.checkIn
      : "";
  const initialCheckOut =
    typeof search.checkOut === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(search.checkOut)
      ? search.checkOut
      : "";
  const initialGuests =
    typeof search.guests === "string" && /^[1-9]\d*$/.test(search.guests)
      ? search.guests
      : "1";

  const id = Number(roomId);
  if (!Number.isSafeInteger(id) || id < 1) {
    notFound();
  }

  await connection();

  let room: Room | null;
  try {
    room = await getRoomById(id);
  } catch (error) {
    console.error("Load room details error:", error);

    return (
      <main className="min-h-screen bg-[#f7f6f2] px-5 py-20 text-center text-[#59635f]">
        Detail kamar belum dapat dimuat. Silakan coba kembali beberapa saat
        lagi.
      </main>
    );
  }

  if (!room) {
    notFound();
  }

  const roomImage = getRoomTypeImage(room.room_type);

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <CustomerHeader actionLabel="Pesan kamar" actionHref="#booking" />

      <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-8 sm:px-8 sm:pt-12 lg:px-14">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#858b85]">
          <Link className="transition hover:text-[#17252d]" href="/">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <Link className="transition hover:text-[#17252d]" href="/rooms">
            Kamar
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#17252d]">Kamar {room.room_number}</span>
        </nav>

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b783e]">
              {room.room_type ?? "Kamar RAMIRA"}
            </p>
            <h1 className="mt-2 font-serif text-4xl leading-tight tracking-[-0.025em] text-[#17252d] sm:text-5xl">
              Kamar {room.room_number}
            </h1>
          </div>
          <p className="text-sm text-[#59635f]">
            Kapasitas hingga {room.capacity} tamu
          </p>
        </div>

        <div className="overflow-hidden rounded-[1.8rem]">
          <div
            aria-label={`${room.room_type ?? "Kamar RAMIRA"} - foto kamar`}
            className="h-[280px] bg-cover bg-center sm:h-[420px] md:h-[520px]"
            role="img"
            style={{ backgroundImage: `url("${roomImage}")` }}
          />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_0.78fr] lg:gap-16">
          <section>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e1d8] pb-7">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#858b85]">
                  Informasi kamar
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#17252d]">
                  {room.room_type ?? "Kamar RAMIRA"}
                </h2>
              </div>
              <div className="rounded-full bg-[#edf4ed] px-4 py-2 text-xs font-semibold text-[#496d4d]">
                {room.status === "available" ? "Tersedia" : "Tidak tersedia"}
              </div>
            </div>
            <p className="mt-7 text-sm leading-7 text-[#68716c]">
              {room.description || "Ruang nyaman untuk menemani perjalanan Anda."}
            </p>

            <section className="mt-8">
              <h3 className="font-serif text-2xl text-[#17252d]">
                Fasilitas kamar
              </h3>
              {room.facilities.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {room.facilities.map((facility) => (
                    <li
                      className="rounded-full border border-[#e5e1d8] bg-white px-4 py-2 text-sm text-[#59635f]"
                      key={facility}
                    >
                      {facility}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-[#747b77]">
                  Informasi fasilitas kamar belum tersedia.
                </p>
              )}
            </section>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#e9e5db] bg-white p-5">
                <p className="text-xs uppercase tracking-[0.14em] text-[#858b85]">
                  Kapasitas
                </p>
                <p className="mt-2 font-serif text-2xl text-[#17252d]">
                  {room.capacity} tamu
                </p>
              </div>
              <div className="rounded-2xl border border-[#e9e5db] bg-white p-5">
                <p className="text-xs uppercase tracking-[0.14em] text-[#858b85]">
                  Harga per malam
                </p>
                <p className="mt-2 font-serif text-2xl text-[#17252d]">
                  {formatPrice(room.price)}
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl bg-[#eae7df] p-5 text-sm leading-6 text-[#68716c]">
              Foto pada halaman ini merupakan ilustrasi. Detail kamar, kapasitas,
              dan harga diambil dari katalog RAMIRA.
            </div>
          </section>

          <aside id="booking">
            {room.status === "available" ? (
              <RoomBookingForm
                capacity={room.capacity}
                initialCheckIn={initialCheckIn}
                initialCheckOut={initialCheckOut}
                initialGuests={initialGuests}
                roomId={room.id}
              />
            ) : (
              <div
                className="rounded-[1.6rem] border border-[#e9e5db] bg-white p-7 text-sm leading-6 text-[#68716c]"
                role="status"
              >
                Kamar ini sedang tidak tersedia untuk pemesanan. Silakan pilih
                kamar lain dari{" "}
                <Link
                  className="font-semibold text-[#8d6d39] underline underline-offset-2"
                  href="/rooms"
                >
                  katalog kamar
                </Link>
                .
              </div>
            )}
          </aside>
        </div>
      </div>
      <CustomerFooter />
    </main>
  );
}

export default function RoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{
    checkIn?: string | string[];
    checkOut?: string | string[];
    guests?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<RoomPageSkeleton />}>
      <RoomDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}
