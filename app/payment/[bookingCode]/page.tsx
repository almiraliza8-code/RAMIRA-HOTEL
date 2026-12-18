import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import PaymentCheckout from "@/components/payment/payment-checkout";
import { CustomerFooter, CustomerHeader } from "@/components/site/customer-chrome";

export const metadata: Metadata = {
  title: "Pembayaran Booking | RAMIRA",
  description:
    "Lihat detail booking RAMIRA, instruksi transfer, dan status pembayaran.",
};

function PaymentPageSkeleton() {
  return (
    <main className="min-h-screen bg-[#f7f6f2]">
      <div className="mx-auto max-w-[1120px] px-5 py-16 sm:px-8 lg:px-14">
        <div className="h-[520px] animate-pulse rounded-[2rem] bg-[#eae7df]" />
      </div>
    </main>
  );
}

async function PaymentPageContent({
  params,
}: {
  params: Promise<{ bookingCode: string }>;
}) {
  await connection();
  const { bookingCode } = await params;
  if (!/^BK-[A-F0-9]{20}$/.test(bookingCode)) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#17252d]">
      <CustomerHeader
        actionLabel="Kembali ke kamar"
        actionHref="/rooms"
        mobileActionLabel="Kamar"
      />

      <PaymentCheckout
        bookingCode={bookingCode}
      />
      <CustomerFooter />
    </main>
  );
}

export default function PaymentPage({
  params,
}: {
  params: Promise<{ bookingCode: string }>;
}) {
  return (
    <Suspense fallback={<PaymentPageSkeleton />}>
      <PaymentPageContent params={params} />
    </Suspense>
  );
}
