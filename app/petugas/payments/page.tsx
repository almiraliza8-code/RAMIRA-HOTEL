import type { Metadata } from "next";
import PetugasPaymentsContent from "@/components/admin/petugas-payments-page";

export const metadata: Metadata = {
  title: "Verifikasi Pembayaran | RAMIRA",
  description: "Tinjau bukti transfer dan terbitkan dokumen booking RAMIRA.",
};

export default function PetugasPaymentsPage() {
  return <PetugasPaymentsContent />;
}
