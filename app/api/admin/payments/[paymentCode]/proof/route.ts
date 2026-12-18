import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { connection, NextResponse } from "next/server";
import {
  getPaymentProofStorageDirectory,
  isPaymentProofFileName,
} from "@/lib/payment-proof-storage";
import { canReviewPayments } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import { getPaymentProofFile } from "@/modules/payment/payment.service";

const paymentCodeSchema = z.string().regex(/^PAY-[A-F0-9]{20}$/);
const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ paymentCode: string }> }
) {
  await connection();

  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json(
        { success: false, message: "Login staff diperlukan." },
        { status: 401 }
      );
    }
    if (!canReviewPayments(staff.role)) {
      return NextResponse.json(
        { success: false, message: "Akses staff tidak mencakup bukti pembayaran." },
        { status: 403 }
      );
    }

    const { paymentCode } = await params;
    const parsedCode = paymentCodeSchema.safeParse(paymentCode);
    if (!parsedCode.success) {
      return NextResponse.json(
        { success: false, message: "Kode pembayaran tidak valid." },
        { status: 400 }
      );
    }

    const proofFile = await getPaymentProofFile(parsedCode.data);
    if (!proofFile) {
      return NextResponse.json(
        { success: false, message: "Bukti pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }
    if (!isPaymentProofFileName(proofFile)) {
      console.error("Invalid payment proof storage key:", parsedCode.data);
      return NextResponse.json(
        { success: false, message: "File bukti pembayaran tidak valid." },
        { status: 500 }
      );
    }

    const filePath = path.join(
      /* turbopackIgnore: true */ getPaymentProofStorageDirectory(),
      proofFile
    );
    const file = await readFile(filePath);
    const extension = path.extname(proofFile).slice(1);

    return new Response(new Uint8Array(file), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="payment-proof.${extension}"`,
        "Content-Type": contentTypes[extension],
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (isMissingFile(error)) {
      return NextResponse.json(
        { success: false, message: "File bukti pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    console.error("Get private payment proof error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil file bukti pembayaran." },
      { status: 500 }
    );
  }
}
