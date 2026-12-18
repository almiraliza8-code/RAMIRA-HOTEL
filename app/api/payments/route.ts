import { z } from "zod";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { connection, NextResponse } from "next/server";
import { getPaymentAccount } from "@/lib/payment-account";
import { getPaymentProofStorageDirectory } from "@/lib/payment-proof-storage";
import {
  BookingForPaymentNotFoundError,
  BookingNotPayableError,
  createTransferPayment,
  PaymentProofAlreadySubmittedError,
} from "@/modules/payment/payment.service";

const paymentSubmissionSchema = z
  .object({
    bookingCode: z.string().regex(/^BK-[A-F0-9]{20}$/),
    email: z
      .string()
      .trim()
      .email()
      .max(100)
      .transform((value) => value.toLowerCase()),
  })
  .strict();

const maxProofSize = 5 * 1024 * 1024;
const extensionByMimeType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function hasExpectedFileSignature(extension: string, file: Buffer): boolean {
  if (extension === "jpg") {
    return file.length >= 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff;
  }
  if (extension === "png") {
    return file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (extension === "webp") {
    return (
      file.length >= 12 &&
      file.toString("ascii", 0, 4) === "RIFF" &&
      file.toString("ascii", 8, 12) === "WEBP"
    );
  }
  return extension === "pdf" && file.toString("ascii", 0, 5) === "%PDF-";
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export async function POST(request: Request) {
  await connection();

  if (!getPaymentAccount()) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Detail rekening pembayaran belum dikonfigurasi. Hubungi pihak hotel.",
      },
      { status: 503 }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = contentLengthHeader ? Number(contentLengthHeader) : null;
  if (
    contentLength !== null &&
    (!Number.isSafeInteger(contentLength) ||
      contentLength < 0 ||
      contentLength > maxProofSize + 64 * 1024)
  ) {
    return NextResponse.json(
      { success: false, message: "Ukuran unggahan maksimal 5 MB." },
      { status: 413 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, message: "Form unggahan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = paymentSubmissionSchema.safeParse({
    bookingCode: formData.get("bookingCode"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsed.error.issues[0]?.message ?? "Data pembayaran tidak valid.",
      },
      { status: 400 }
    );
  }

  const uploadedFile = formData.get("proof");
  if (!(uploadedFile instanceof File)) {
    return NextResponse.json(
      { success: false, message: "Pilih file bukti pembayaran." },
      { status: 400 }
    );
  }
  if (uploadedFile.size < 1 || uploadedFile.size > maxProofSize) {
    return NextResponse.json(
      { success: false, message: "Ukuran file bukti harus maksimal 5 MB." },
      { status: 413 }
    );
  }

  const extension = extensionByMimeType[uploadedFile.type];
  if (!extension) {
    return NextResponse.json(
      {
        success: false,
        message: "Format file harus JPG, PNG, WebP, atau PDF.",
      },
      { status: 400 }
    );
  }

  let proofBuffer: Buffer;
  try {
    proofBuffer = Buffer.from(await uploadedFile.arrayBuffer());
  } catch {
    return NextResponse.json(
      { success: false, message: "File bukti pembayaran tidak dapat dibaca." },
      { status: 400 }
    );
  }
  if (!hasExpectedFileSignature(extension, proofBuffer)) {
    return NextResponse.json(
      {
        success: false,
        message: "Isi file tidak sesuai dengan format bukti pembayaran.",
      },
      { status: 400 }
    );
  }

  const fileName = `${randomUUID()}.${extension}`;
  const filePath = path.join(
    /* turbopackIgnore: true */ getPaymentProofStorageDirectory(),
    fileName
  );
  let proofFileSaved = false;
  try {
    await mkdir(getPaymentProofStorageDirectory(), { recursive: true });
    await writeFile(filePath, proofBuffer, { flag: "wx", mode: 0o600 });
    proofFileSaved = true;

    const payment = await createTransferPayment({
      ...parsed.data,
      proofFile: fileName,
    });

    return NextResponse.json({
      success: true,
      message: "Bukti pembayaran terkirim dan menunggu verifikasi tim RAMIRA.",
      data: payment,
    });
  } catch (error) {
    if (proofFileSaved) {
      try {
        await unlink(filePath);
      } catch (cleanupError) {
        if (!isMissingFile(cleanupError)) {
          console.error("Failed to remove unlinked payment proof:", cleanupError);
        }
      }
    }

    if (error instanceof BookingForPaymentNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }

    if (
      error instanceof BookingNotPayableError ||
      error instanceof PaymentProofAlreadySubmittedError
    ) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Submit payment proof error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengirim bukti pembayaran." },
      { status: 500 }
    );
  }
}
