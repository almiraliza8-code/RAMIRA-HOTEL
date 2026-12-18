import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { getRoomTypeImage } from "@/modules/rooms/room-images";
import { getHotelFacilities } from "@/modules/hotel-facilities/hotel-facilities.service";
import type { Room } from "@/modules/rooms/rooms.types";
import { getAllRooms } from "@/services/rooms.service";
import RoomSearch from "@/components/home/room-search";
import HomeQuickMenu, {
  HomeQuickMenuFallback,
} from "@/components/home/home-quick-menu";

const heroImage =
  "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2200&q=88";

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M7 17 17 7M7 7h10v10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M4.5 12h15m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  const nameClass = light ? "text-white" : "text-[#14212b]";
  const taglineClass = light ? "text-white/60" : "text-[#7b817e]";

  return (
    <a
      aria-label="RAMIRA, kembali ke beranda"
      className="flex items-center gap-3"
      href="#top"
    >
      <span className="grid h-10 w-10 place-items-center rounded-full border border-[#c7a86a] text-[#c7a86a]">
        <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
          <path
            d="M4 16.5c2.2-2 4.5-2 6.7 0s4.5 2 6.7 0 4.5-2 6.6 0M4 11.5c2.2-2 4.5-2 6.7 0s4.5 2 6.7 0 4.5-2 6.6 0"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.35"
          />
        </svg>
      </span>
      <span className="leading-none">
        <span className={`block font-serif text-[1.35rem] tracking-[0.16em] ${nameClass}`}>
          RAMIRA
        </span>
        <span className={`mt-1 block text-[0.55rem] tracking-[0.29em] ${taglineClass}`}>
          STAY, THOUGHTFULLY
        </span>
      </span>
    </a>
  );
}

function Navigation() {
  return (
    <header className="absolute inset-x-0 top-0 z-30 border-b border-white/15">
      <div className="mx-auto flex h-[82px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
        <Brand light />
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-9 text-sm text-white/85 md:flex"
        >
          <Link className="transition hover:text-white" href="/rooms">
            Kamar
          </Link>
          <a className="transition hover:text-white" href="#experience">
            Pengalaman
          </a>
          <a className="transition hover:text-white" href="#about">
            Tentang
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <a
            className="hidden text-sm text-white/90 transition hover:text-white sm:inline-flex"
            href="#booking-search"
          >
            Reservasi
          </a>
          <a
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#c7a86a] px-5 text-xs font-semibold tracking-wide text-[#14212b] transition hover:bg-[#d7bb82]"
            href="#booking-search"
          >
            Cari kamar <ArrowIcon diagonal />
          </a>
          <Suspense fallback={<HomeQuickMenuFallback />}>
            <HomeQuickMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section
      className="relative flex min-h-[720px] items-center overflow-hidden bg-[#18242a] pb-36 pt-32 sm:min-h-[760px] sm:pb-40"
      id="top"
    >
      <div
        aria-label="Pemandangan hotel tropis dengan kolam renang saat senja"
        className="absolute inset-0 bg-cover bg-center"
        role="img"
        style={{ backgroundImage: `url("${heroImage}")` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#10191f]/80 via-[#10191f]/45 to-[#10191f]/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#10191f]/45 via-transparent to-[#10191f]/25" />
      <Navigation />

      <div className="relative mx-auto w-full max-w-[1440px] px-5 pt-14 sm:px-8 lg:px-14">
        <div className="max-w-3xl">
          <p className="mb-6 flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-[#e2c992]">
            <span className="h-px w-9 bg-[#c7a86a]" />
            Tempat untuk merasa lebih dekat
          </p>
          <h1 className="max-w-3xl font-serif text-5xl font-normal leading-[1.08] tracking-[-0.035em] text-white sm:text-6xl md:text-7xl lg:text-[5.5rem]">
            Temukan jeda
            <br />
            yang terasa <span className="italic text-[#e2c992]">berarti.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-white/78 sm:text-lg sm:leading-8">
            Pilih ruang yang tepat untuk perjalanan Anda. Awali pengalaman
            menginap dengan pencarian yang mudah dan pilihan kamar yang nyata.
          </p>
          <a
            className="mt-9 inline-flex items-center gap-3 text-sm font-medium text-white transition hover:text-[#e2c992]"
            href="#booking-search"
          >
            Mulai pencarian <ArrowIcon />
          </a>
        </div>
        <div className="absolute bottom-10 right-5 hidden max-w-[220px] border-l border-[#d6bb82]/70 pl-5 text-xs leading-5 text-white/75 lg:block">
          Ruang untuk beristirahat.
          <br />
          Waktu untuk kembali pada diri sendiri.
        </div>
      </div>
      <div className="absolute bottom-0 left-0 h-20 w-full bg-gradient-to-t from-[#f7f6f2] to-transparent" />
    </section>
  );
}

function RoomCard({ room }: { room: Room }) {
  const image = getRoomTypeImage(room.room_type);
  return (
    <article className="group overflow-hidden rounded-[1.4rem] bg-white shadow-[0_12px_42px_rgba(27,37,40,0.06)]">
      <div
        aria-hidden="true"
        className="relative h-64 overflow-hidden bg-cover bg-center transition duration-700 group-hover:scale-[1.02]"
        style={{ backgroundImage: `url("${image}")` }}
      >
        <span className="absolute left-5 top-5 rounded-full border border-white/40 bg-[#14212b]/40 px-3 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.15em] text-white backdrop-blur">
          {room.room_type ?? "Kamar pilihan"}
        </span>
      </div>
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#888c86]">
              Kamar {room.room_number}
            </p>
            <Link
              className="mt-2 block font-serif text-2xl text-[#17252d]"
              href={`/rooms/${room.id}`}
            >
              {room.room_type ?? "Ruang menginap"}
            </Link>
          </div>
          <p className="shrink-0 text-right">
            <span className="block text-xs text-[#8a8e88]">mulai dari</span>
            <span className="mt-1 block text-sm font-semibold text-[#17252d]">
              {new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0,
              }).format(room.price)}
            </span>
            <span className="text-xs text-[#8a8e88]">/ malam</span>
          </p>
        </div>
        <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-6 text-[#747b77]">
          {room.description || "Ruang nyaman untuk menemani perjalanan Anda."}
        </p>
        {room.facilities.length > 0 && (
          <p className="mt-3 line-clamp-1 text-xs text-[#8a6e3d]">
            {room.facilities.slice(0, 3).join(" · ")}
          </p>
        )}
        <div className="mt-6 flex items-center justify-between border-t border-[#eeece6] pt-5">
          <span className="text-sm text-[#59635f]">
            Hingga {room.capacity} tamu
          </span>
          <Link
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#9c7a3c] transition hover:gap-3"
            href={`/rooms/${room.id}`}
          >
            Lihat detail <ArrowIcon />
          </Link>
        </div>
      </div>
    </article>
  );
}

async function RoomHighlights() {
  await connection();

  let rooms: Room[];
  try {
    rooms = await getAllRooms();
  } catch (error) {
    console.error("Load homepage rooms error:", error);

    return (
      <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-14" id="rooms">
        <div
          className="rounded-3xl border border-[#e5ded0] bg-white p-8 text-center text-[#59635f]"
          role="status"
        >
          Katalog kamar belum dapat dimuat. Silakan coba kembali beberapa saat
          lagi.
        </div>
      </section>
    );
  }

  const featuredRooms = rooms
    .filter((room) => room.status === "available")
    .slice(0, 3);

  return (
    <section
      className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 sm:py-28 lg:px-14"
      id="rooms"
    >
      <div className="mb-10 flex flex-col justify-between gap-5 sm:mb-14 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#a17d40]">
            Pilihan kamar
          </p>
          <h2 className="mt-4 max-w-2xl font-serif text-4xl leading-tight tracking-[-0.02em] text-[#17252d] sm:text-5xl">
            Ruang yang pas,
            <br className="hidden sm:block" /> untuk cerita Anda.
          </h2>
        </div>
        <div className="flex max-w-sm flex-col items-start gap-4">
          <p className="text-sm leading-6 text-[#737a75]">
            Jelajahi pilihan kamar dari katalog kami, lalu tentukan tanggal yang
            paling sesuai dengan rencana perjalanan.
          </p>
          <Link
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#8d6d39] transition hover:gap-3"
            href="/rooms"
          >
            Lihat semua kamar <ArrowIcon />
          </Link>
        </div>
      </div>
      {featuredRooms.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {featuredRooms.map((room) => (
            <RoomCard key={room.id} room={room} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-[#d9d4c9] bg-white/70 px-6 py-14 text-center text-sm text-[#737a75]">
          Belum ada kamar tersedia di katalog saat ini.
        </div>
      )}
    </section>
  );
}

async function ExperienceSection() {
  await connection();

  let facilities: Awaited<ReturnType<typeof getHotelFacilities>>;
  try {
    facilities = await getHotelFacilities();
  } catch (error) {
    console.error("Load hotel facilities error:", error);
    return (
      <section className="bg-[#eae7df] py-20 sm:py-24" id="experience">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
          <p
            className="rounded-xl border border-[#e5ded0] bg-white px-5 py-4 text-sm text-[#59635f]"
            role="alert"
          >
            Informasi fasilitas hotel belum dapat dimuat. Silakan coba kembali
            beberapa saat lagi.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-[#eae7df] py-20 sm:py-24" id="experience">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="mb-10 flex flex-col justify-between gap-6 sm:mb-12 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b783e]">
              Fasilitas RAMIRA
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-tight tracking-[-0.02em] text-[#17252d] sm:text-5xl">
              Nikmati setiap momen menginap.
            </h2>
          </div>
          <div className="flex max-w-sm flex-col items-start gap-4">
            <p className="text-sm leading-6 text-[#68716c]">
              Dari berenang dengan pemandangan indah hingga bersantai di taman,
              temukan ruang untuk menikmati waktu Anda.
            </p>
            <a
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8c6b36] transition hover:gap-3 hover:text-[#62491e]"
              href="#booking-search"
            >
              Cari kamar <ArrowIcon />
            </a>
          </div>
        </div>
        {facilities.length === 0 ? (
          <p
            className="rounded-xl border border-dashed border-[#d9d4c9] bg-white/70 px-6 py-10 text-center text-sm text-[#59635f]"
            role="status"
          >
            Informasi fasilitas hotel belum tersedia.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {facilities.map((facility, index) => (
              <article
                className={`group relative isolate flex h-64 flex-col justify-end overflow-hidden rounded-[1.4rem] bg-[#17252d] p-6 text-white sm:h-72 ${
                  index < 2
                    ? "sm:col-span-1 lg:col-span-3"
                    : index === 4
                      ? "sm:col-span-2 lg:col-span-2"
                      : "lg:col-span-2"
                }`}
                key={facility.id}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-cover bg-center transition duration-700 group-hover:scale-105"
                  style={{ backgroundImage: `url("${facility.image}")` }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-[#10191f]/90 via-[#10191f]/25 to-transparent"
                />
                <h3 className="font-serif text-2xl leading-tight">
                  {facility.name}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-5 text-white/80">
                  {facility.description}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ExperienceSectionSkeleton() {
  return (
    <section
      aria-label="Memuat fasilitas hotel"
      className="bg-[#eae7df] py-20 sm:py-24"
      id="experience"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="h-72 animate-pulse rounded-3xl bg-[#d8d4cb]" />
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 sm:py-28 lg:px-14" id="about">
      <div className="relative overflow-hidden rounded-[2rem] bg-[#162229]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-50"
          style={{
            backgroundImage:
              'url("https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1800&q=85")',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#10191f]/90 via-[#10191f]/65 to-[#10191f]/15" />
        <div className="relative max-w-2xl px-7 py-16 sm:px-12 sm:py-20 lg:px-16 lg:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e0c58d]">
            RAMIRA STAY
          </p>
          <h2 className="mt-5 font-serif text-4xl leading-tight text-white sm:text-5xl">
            Ruang untuk singgah.
            <br />
            Waktu untuk kembali.
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/75">
            Mulai rencanakan pengalaman menginap Anda dengan menjelajahi
            pilihan kamar yang tersedia.
          </p>
          <a
            className="mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-[#c7a86a] px-6 text-sm font-semibold text-[#17252d] transition hover:bg-[#dcc18a]"
            href="#booking-search"
          >
            Temukan kamar <ArrowIcon diagonal />
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[#14212b] text-white">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-end md:justify-between lg:px-14">
        <div>
          <Brand light />
          <p className="mt-4 max-w-sm text-xs leading-5 text-white/55">
            Pengalaman menginap yang dimulai dari pilihan kamar yang tepat.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/65">
          <Link className="hover:text-white" href="/rooms">
            Kamar
          </Link>
          <Link className="hover:text-white" href="/bookings">
            Booking Saya
          </Link>
          <a className="hover:text-white" href="#experience">
            Pengalaman
          </a>
          <a className="hover:text-white" href="#top">
            Kembali ke atas
          </a>
          <Link className="hover:text-white" href="/admin/login">
            Login Admin / Staf
          </Link>
        </div>
        <p className="text-xs text-white/45">
          © RAMIRA
        </p>
      </div>
    </footer>
  );
}

function RoomHighlightsSkeleton() {
  return (
    <section
      aria-label="Memuat pilihan kamar"
      className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-14"
      id="rooms"
    >
      <div className="h-64 animate-pulse rounded-3xl bg-[#eae7df]" />
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <Hero />
      <RoomSearch />
      <section className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
        <div className="grid gap-7 md:grid-cols-[0.8fr_1.2fr] md:items-center md:gap-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#96713a]">
              Filosofi RAMIRA
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-tight text-[#17252d] sm:text-4xl">
              Waktu yang lebih personal.
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-[#737a75]">
              Ruang untuk beristirahat, dengan pengalaman yang terasa dekat
              dengan diri Anda.
            </p>
          </div>
          <blockquote>
            <p className="font-serif text-xl leading-relaxed text-[#27363c] sm:text-2xl">
              Ada perjalanan yang tak membutuhkan banyak rencana—hanya{" "}
              <span className="italic text-[#96713a]">
                tempat istirahat yang terasa tepat.
              </span>
            </p>
            <footer className="mt-4 text-xs text-[#7b8282]">
              Pengalaman menginap RAMIRA
            </footer>
          </blockquote>
        </div>
      </section>
      <Suspense fallback={<RoomHighlightsSkeleton />}>
        <RoomHighlights />
      </Suspense>
      <Suspense fallback={<ExperienceSectionSkeleton />}>
        <ExperienceSection />
      </Suspense>
      <AboutSection />
      <Footer />
    </main>
  );
}
