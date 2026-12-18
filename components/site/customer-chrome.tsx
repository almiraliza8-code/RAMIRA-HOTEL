import Link from "next/link";

function CustomerBrand() {
  return (
    <Link
      aria-label="RAMIRA, kembali ke beranda"
      className="group flex items-center gap-3"
      href="/"
    >
      <span className="grid h-10 w-10 place-items-center rounded-full border border-[#c7a86a] text-[#9b783e] transition group-hover:bg-[#faf6eb]">
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M4 16.5c2.2-2 4.5-2 6.7 0s4.5 2 6.7 0 4.5-2 6.6 0M4 11.5c2.2-2 4.5-2 6.7 0s4.5 2 6.7 0 4.5-2 6.6 0"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.35"
          />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block font-serif text-[1.3rem] tracking-[0.16em] text-[#14212b]">
          RAMIRA
        </span>
        <span className="mt-1 block text-[0.55rem] tracking-[0.25em] text-[#858b85]">
          STAY, THOUGHTFULLY
        </span>
      </span>
    </Link>
  );
}

export function CustomerHeader({
  actionLabel = "Mulai reservasi",
  actionHref = "/#booking-search",
  mobileActionLabel = "Pesan",
}: {
  actionLabel?: string;
  actionHref?: string;
  mobileActionLabel?: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#eae6dc]/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-14">
        <CustomerBrand />

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-8 text-sm text-[#59635f] md:flex"
        >
          <Link className="transition hover:text-[#17252d]" href="/rooms">
            Kamar
          </Link>
          <Link className="transition hover:text-[#17252d]" href="/bookings">
            Booking Saya
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            className="hidden min-h-11 items-center justify-center rounded-full bg-[#17252d] px-5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#263b44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50] sm:inline-flex"
            href={actionHref}
          >
            {actionLabel}
          </Link>
          <details className="relative md:hidden">
            <summary
              aria-label="Buka navigasi"
              className="grid h-11 w-11 cursor-pointer list-none place-items-center rounded-full border border-[#e6e2d9] text-[#17252d] transition hover:bg-[#f7f6f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50] [&::-webkit-details-marker]:hidden"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.6"
                />
              </svg>
            </summary>
            <nav
              aria-label="Navigasi seluler"
              className="absolute right-0 top-14 grid w-64 gap-1 rounded-2xl border border-[#e9e5db] bg-white p-2 text-sm text-[#17252d] shadow-[0_20px_60px_rgba(16,25,31,0.16)]"
            >
              <Link
                className="rounded-xl px-4 py-3 transition hover:bg-[#f4f1e9]"
                href="/rooms"
              >
                Jelajahi kamar
              </Link>
              <Link
                className="rounded-xl px-4 py-3 transition hover:bg-[#f4f1e9]"
                href="/bookings"
              >
                Booking Saya
              </Link>
              <Link
                className="rounded-xl bg-[#17252d] px-4 py-3 font-semibold text-white transition hover:bg-[#263b44]"
                href={actionHref}
              >
                {actionLabel}
              </Link>
            </nav>
          </details>
          <Link
            aria-label={actionLabel}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#17252d] px-4 text-xs font-semibold text-white transition hover:bg-[#263b44] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b18d50] sm:hidden"
            href={actionHref}
          >
            {mobileActionLabel}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function CustomerFooter() {
  return (
    <footer className="bg-[#14212b] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto] md:items-end lg:px-14">
        <div>
          <Link
            aria-label="RAMIRA, kembali ke beranda"
            className="inline-flex items-center gap-3"
            href="/"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full border border-[#c7a86a] text-[#d7bb82]">
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4 16.5c2.2-2 4.5-2 6.7 0s4.5 2 6.7 0 4.5-2 6.6 0M4 11.5c2.2-2 4.5-2 6.7 0s4.5 2 6.7 0 4.5-2 6.6 0"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.35"
                />
              </svg>
            </span>
            <span className="leading-none">
              <span className="block font-serif text-xl tracking-[0.16em]">
                RAMIRA
              </span>
              <span className="mt-1 block text-[0.55rem] tracking-[0.25em] text-white/55">
                STAY, THOUGHTFULLY
              </span>
            </span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-6 text-white/60">
            Temukan ruang yang tepat untuk perjalanan Anda, dari pencarian
            kamar hingga konfirmasi reservasi.
          </p>
        </div>

        <nav
          aria-label="Navigasi footer"
          className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/65"
        >
          <Link className="transition hover:text-white" href="/rooms">
            Jelajahi kamar
          </Link>
          <Link className="transition hover:text-white" href="/bookings">
            Booking Saya
          </Link>
          <Link className="transition hover:text-white" href="/admin/login">
            Login staf
          </Link>
        </nav>
        <p className="border-t border-white/10 pt-5 text-xs text-white/45 md:col-span-2">
          © RAMIRA
        </p>
      </div>
    </footer>
  );
}
