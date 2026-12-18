import type { Metadata } from "next";
import CustomerBookingHistory from "@/components/booking/customer-booking-history";
import { CustomerFooter, CustomerHeader } from "@/components/site/customer-chrome";

export const metadata: Metadata = {
  title: "Booking Saya | RAMIRA",
  description: "Lihat riwayat booking, struk pembayaran, dan kartu hotel RAMIRA.",
};

export default function BookingsPage() {
  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <CustomerHeader />

      <section className="bg-[#17252d] text-white">
        <div className="mx-auto max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16 lg:px-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#e2c992]">
            Perjalanan Anda
          </p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">
            Booking Saya
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70">
            Masukkan nomor telepon yang digunakan saat memesan untuk melihat
            riwayat reservasi, struk, dan kartu hotel Anda.
          </p>
        </div>
      </section>

      <CustomerBookingHistory />
      <CustomerFooter />
    </main>
  );
}
