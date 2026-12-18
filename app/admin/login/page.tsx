import type { Metadata } from "next";
import Link from "next/link";
import AdminLoginForm from "@/components/admin/admin-login-form";

export const metadata: Metadata = {
  title: "Login Staff | RAMIRA",
  description: "Masuk ke panel operasional RAMIRA.",
};

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 bg-[#f7f6f2] text-[#17252d] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#17252d] text-white lg:flex">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url("/images/rooms/suite.jpg")' }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#10191f]/85 via-[#10191f]/65 to-[#10191f]/45"
        />
        <div className="relative z-10 flex min-h-screen w-full flex-col justify-between p-10 xl:p-14">
          <Link
            aria-label="RAMIRA, kembali ke beranda"
            href="/"
            className="w-fit"
          >
            <span className="block font-serif text-2xl tracking-[0.18em]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.6rem] tracking-[0.3em] text-white/65">
              STAY, THOUGHTFULLY
            </span>
          </Link>
          <div className="max-w-xl pb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e2c992]">
              Akses khusus staf
            </p>
            <h1 className="mt-4 font-serif text-5xl leading-[1.12] tracking-[-0.02em] xl:text-6xl">
              Pengalaman istimewa dimulai dari setiap detail.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-white/75">
              Satu akses untuk tim RAMIRA yang memastikan setiap kunjungan
              berjalan dengan baik.
            </p>
          </div>
          <p className="text-xs tracking-wide text-white/60">
            ADMIN · MANAGER · PETUGAS
          </p>
        </div>
      </section>

      <section className="flex min-h-screen min-w-0 items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[460px]">
          <Link
            aria-label="RAMIRA, kembali ke beranda"
            className="mb-10 inline-block leading-none lg:hidden"
            href="/"
          >
            <span className="block font-serif text-[1.35rem] tracking-[0.16em] text-[#14212b]">
              RAMIRA
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.29em] text-[#7b817e]">
              STAY, THOUGHTFULLY
            </span>
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
            Portal staf RAMIRA
          </p>
          <h2 className="mt-3 font-serif text-4xl tracking-[-0.025em] sm:text-5xl">
            Selamat datang kembali.
          </h2>
          <p className="mt-3 text-sm leading-6 text-[#747b77]">
            Masuk dengan username atau email dan kata sandi akun staf Anda.
          </p>

          <div className="mt-7 rounded-[1.5rem] border border-[#e9e5db] bg-white p-5 shadow-[0_18px_55px_rgba(27,37,40,0.07)] sm:p-7">
            <AdminLoginForm />
          </div>

          <section aria-labelledby="staff-dashboards" className="mt-7">
            <div className="flex items-center justify-between gap-3">
              <h3
                className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9b783e]"
                id="staff-dashboards"
              >
                Dashboard staf
              </h3>
              <span className="text-xs text-[#8b918c]">
                Akses sesuai peran
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                {
                  title: "Admin",
                  description: "Kelola hotel",
                  href: "/admin",
                },
                {
                  title: "Manager",
                  description: "Laporan",
                  href: "/manager",
                },
                {
                  title: "Petugas",
                  description: "Booking tamu",
                  href: "/petugas",
                },
              ].map((dashboard) => (
                <Link
                  className="rounded-xl border border-[#e9e5db] bg-white px-3 py-3 transition hover:border-[#c7a86a] hover:bg-[#fbfaf7]"
                  href={dashboard.href}
                  key={dashboard.href}
                >
                  <span className="block text-sm font-semibold text-[#17252d]">
                    {dashboard.title}
                  </span>
                  <span className="mt-1 block text-[0.68rem] leading-4 text-[#747b77]">
                    {dashboard.description}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <Link
            className="mt-6 inline-block text-sm text-[#7b817e] transition hover:text-[#17252d]"
            href="/"
          >
            Kembali ke website
          </Link>
        </div>
      </section>
    </main>
  );
}
