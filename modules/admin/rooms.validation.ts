import { z } from "zod";

export const adminRoomStatusSchema = z.enum([
  "available",
  "occupied",
  "maintenance",
]);

export const adminFacilityInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama fasilitas wajib diisi.")
      .max(100, "Nama fasilitas maksimal 100 karakter."),
    description: z
      .string()
      .trim()
      .max(255, "Deskripsi fasilitas maksimal 255 karakter."),
  })
  .strict();

export const adminRoomInputSchema = z
  .object({
    roomNumber: z
      .string()
      .trim()
      .min(1, "Nomor kamar wajib diisi.")
      .max(10, "Nomor kamar maksimal 10 karakter.")
      .regex(/^[A-Za-z0-9-]+$/, "Nomor kamar hanya boleh berisi huruf, angka, dan tanda hubung."),
    roomTypeId: z.coerce.number().int().positive("Pilih tipe kamar."),
    price: z.coerce
      .number()
      .finite()
      .min(0, "Harga tidak boleh kurang dari nol.")
      .max(9_999_999_999.99, "Harga melebihi batas database."),
    capacity: z.coerce
      .number()
      .int()
      .min(1, "Kapasitas minimal satu tamu.")
      .max(100, "Kapasitas maksimal 100 tamu."),
    description: z.string().trim().max(5000, "Deskripsi maksimal 5000 karakter."),
    facilityIds: z.array(z.coerce.number().int().positive()).max(50),
    status: adminRoomStatusSchema,
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.facilityIds).size !== value.facilityIds.length) {
      context.addIssue({
        code: "custom",
        message: "Fasilitas kamar tidak boleh dipilih lebih dari sekali.",
        path: ["facilityIds"],
      });
    }
  });

export type AdminRoomInput = z.infer<typeof adminRoomInputSchema>;
export type AdminFacilityInput = z.infer<typeof adminFacilityInputSchema>;
