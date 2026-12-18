"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import AdminFacilityManager from "@/components/admin/admin-facility-manager";
import {
  adminRoomInputSchema,
  adminRoomStatusSchema,
} from "@/modules/admin/rooms.validation";

const roomTypeSchema = z.object({
  id: z.number(),
  name: z.string(),
  basePrice: z.number(),
  capacity: z.number(),
});
const facilityItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  roomCount: z.number(),
});
const roomItemSchema = z.object({
  id: z.number(),
  roomNumber: z.string(),
  roomTypeId: z.number().nullable(),
  roomType: z.string(),
  price: z.number(),
  capacity: z.number(),
  description: z.string().nullable(),
  status: adminRoomStatusSchema.nullable(),
  bookingCount: z.number(),
  facilityIds: z.array(z.number()),
  facilities: z.array(z.string()),
});
const listResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      rooms: z.array(roomItemSchema),
      roomTypes: z.array(roomTypeSchema),
      facilities: z.array(facilityItemSchema),
    })
    .optional(),
});
const mutationResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

type RoomItem = z.infer<typeof roomItemSchema>;
type RoomType = z.infer<typeof roomTypeSchema>;
type FacilityItem = z.infer<typeof facilityItemSchema>;
type RoomStatus = z.infer<typeof adminRoomStatusSchema>;
type RoomForm = {
  roomNumber: string;
  roomTypeId: string;
  price: string;
  capacity: string;
  description: string;
  facilityIds: number[];
  status: string;
};

const emptyForm: RoomForm = {
  roomNumber: "",
  roomTypeId: "",
  price: "",
  capacity: "",
  description: "",
  facilityIds: [],
  status: "available",
};
const roomStatusLabels: Record<RoomStatus, string> = {
  available: "Tersedia",
  occupied: "Tidak tersedia",
  maintenance: "Dalam perawatan",
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function AdminRooms() {
  const router = useRouter();
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [facilities, setFacilities] = useState<FacilityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyRoomId, setBusyRoomId] = useState<number | null>(null);
  const [editingRoomId, setEditingRoomId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState<RoomForm>(emptyForm);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadRooms() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/admin/rooms", {
          cache: "no-store",
        });
        const payload: unknown = await response.json();
        const parsed = listResponseSchema.safeParse(payload);

        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!parsed.success) {
          throw new Error("Respons data kamar tidak dapat diproses.");
        }
        if (!response.ok || !parsed.data.success || !parsed.data.data) {
          throw new Error(parsed.data.message ?? "Gagal mengambil data kamar.");
        }

        if (isActive) {
          setRooms(parsed.data.data.rooms);
          setRoomTypes(parsed.data.data.roomTypes);
          setFacilities(parsed.data.data.facilities);
        }
      } catch (loadError) {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Terjadi kesalahan saat mengambil data kamar."
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadRooms();
    return () => {
      isActive = false;
    };
  }, [reloadKey, router]);

  function startCreate() {
    setEditingRoomId(null);
    setForm(emptyForm);
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  function startEdit(room: RoomItem) {
    setEditingRoomId(room.id);
    const matchingRoomType = roomTypes.find(
      (roomType) => roomType.name === room.roomType
    );
    setForm({
      roomNumber: room.roomNumber,
      roomTypeId: String(room.roomTypeId ?? matchingRoomType?.id ?? ""),
      price: String(room.price),
      capacity: String(room.capacity),
      description: room.description ?? "",
      facilityIds: room.facilityIds,
      status: room.status ?? "",
    });
    setError(null);
    setNotice(null);
    setIsFormOpen(true);
  }

  async function saveRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsedInput = adminRoomInputSchema.safeParse(form);
    if (!parsedInput.success) {
      setError(
        parsedInput.error.issues[0]?.message ?? "Periksa kembali data kamar."
      );
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        editingRoomId
          ? `/api/admin/rooms/${editingRoomId}`
          : "/api/admin/rooms",
        {
          method: editingRoomId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsedInput.data),
        }
      );
      const payload: unknown = await response.json();
      const parsed = mutationResponseSchema.safeParse(payload);

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!parsed.success) {
        throw new Error("Respons penyimpanan kamar tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Data kamar gagal disimpan.");
      }

      setNotice(parsed.data.message ?? "Data kamar berhasil disimpan.");
      setIsFormOpen(false);
      setEditingRoomId(null);
      setForm(emptyForm);
      setReloadKey((current) => current + 1);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Terjadi kesalahan saat menyimpan kamar."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeRoom(room: RoomItem) {
    if (room.bookingCount > 0) {
      setError("Kamar dengan riwayat booking tidak dapat dihapus.");
      return;
    }
    if (
      !window.confirm(
        `Hapus kamar ${room.roomNumber}? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    setError(null);
    setNotice(null);
    setBusyRoomId(room.id);
    try {
      const response = await fetch(`/api/admin/rooms/${room.id}`, {
        method: "DELETE",
      });
      const payload: unknown = await response.json();
      const parsed = mutationResponseSchema.safeParse(payload);

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!parsed.success) {
        throw new Error("Respons penghapusan kamar tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Kamar gagal dihapus.");
      }

      setNotice(parsed.data.message ?? "Kamar berhasil dihapus.");
      setReloadKey((current) => current + 1);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Terjadi kesalahan saat menghapus kamar."
      );
    } finally {
      setBusyRoomId(null);
    }
  }

  function updateForm(field: keyof RoomForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b783e]">
            Inventaris
          </p>
          <h1 className="mt-2 font-serif text-4xl text-[#17252d]">
            Manajemen kamar
          </h1>
        </div>
        <button
          className="inline-flex h-11 items-center justify-center rounded-full bg-[#17252d] px-5 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-50"
          disabled={roomTypes.length === 0 || isLoading}
          onClick={startCreate}
          type="button"
        >
          Tambah kamar
        </button>
      </div>

      <p className="mb-5 text-xs leading-5 text-[#747b77]">
        Nomor dan tipe kamar dikunci setelah memiliki booking agar riwayat
        reservasi tetap konsisten. Kamar yang memiliki booking tidak dapat
        dihapus.
      </p>

      {error && (
        <p
          className="mb-5 rounded-xl bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="mb-5 rounded-xl border border-[#cbdcc9] bg-[#f0f6ef] px-4 py-3 text-sm text-[#496d4d]"
          role="status"
        >
          {notice}
        </p>
      )}

      <AdminFacilityManager
        facilities={facilities}
        onChanged={() => setReloadKey((current) => current + 1)}
      />

      {roomTypes.length === 0 && !isLoading && (
        <p
          className="mb-5 rounded-xl bg-[#f5f0e7] px-4 py-3 text-sm text-[#806333]"
          role="status"
        >
          Belum ada tipe kamar di database. Tambahkan tipe kamar terlebih
          dahulu sebelum membuat kamar.
        </p>
      )}

      {isFormOpen && (
        <form
          className="mb-7 rounded-[1.5rem] border border-[#e9e5db] bg-white p-5 shadow-[0_12px_36px_rgba(27,37,40,0.04)] sm:p-7"
          onSubmit={(event) => void saveRoom(event)}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
                Data kamar
              </p>
              <h2 className="mt-2 font-serif text-2xl text-[#17252d]">
                {editingRoomId ? "Edit kamar" : "Tambah kamar"}
              </h2>
            </div>
            <button
              className="text-xs font-semibold text-[#747b77] hover:text-[#17252d]"
              onClick={() => {
                setIsFormOpen(false);
                setEditingRoomId(null);
                setForm(emptyForm);
              }}
              type="button"
            >
              Tutup
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Nomor kamar
              <input
                autoComplete="off"
                className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20 disabled:bg-[#f1f0ec] disabled:text-[#878b86]"
                disabled={
                  Boolean(
                    rooms.find((room) => room.id === editingRoomId)
                      ?.bookingCount
                  )
                }
                maxLength={10}
                onChange={(event) =>
                  updateForm("roomNumber", event.target.value)
                }
                required
                value={form.roomNumber}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Tipe kamar
              <select
                className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20 disabled:bg-[#f1f0ec] disabled:text-[#878b86]"
                disabled={
                  Boolean(
                    rooms.find((room) => room.id === editingRoomId)
                      ?.bookingCount
                  ) || roomTypes.length === 0
                }
                onChange={(event) => {
                  const selectedType = roomTypes.find(
                    (roomType) => String(roomType.id) === event.target.value
                  );
                  setForm((current) => ({
                    ...current,
                    roomTypeId: event.target.value,
                    ...(editingRoomId === null && selectedType
                      ? {
                          price: String(selectedType.basePrice),
                          capacity: String(selectedType.capacity),
                        }
                      : {}),
                  }));
                }}
                required
                value={form.roomTypeId}
              >
                <option value="">Pilih tipe kamar</option>
                {roomTypes.map((roomType) => (
                  <option key={roomType.id} value={roomType.id}>
                    {roomType.name} · Kapasitas {roomType.capacity}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Harga per malam (Rp)
              <input
                className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                min="0"
                onChange={(event) => updateForm("price", event.target.value)}
                required
                step="1000"
                type="number"
                value={form.price}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Kapasitas tamu
              <input
                className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                min="1"
                max="100"
                onChange={(event) =>
                  updateForm("capacity", event.target.value)
                }
                required
                type="number"
                value={form.capacity}
              />
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
              Status
              <select
                className="h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                onChange={(event) => updateForm("status", event.target.value)}
                required
                value={form.status}
              >
                <option value="">Pilih status</option>
                {adminRoomStatusSchema.options.map((status) => (
                  <option key={status} value={status}>
                    {roomStatusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-xs font-semibold text-[#626c66] sm:col-span-2 lg:col-span-1">
              Deskripsi
              <textarea
                className="min-h-11 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 py-2 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
                maxLength={5000}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                value={form.description}
              />
            </label>
          </div>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-[#626c66]">
              Fasilitas kamar
            </legend>
            {facilities.length === 0 ? (
              <p className="mt-2 text-xs text-[#858b85]">
                Tambahkan fasilitas pada bagian pengelolaan fasilitas di atas.
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {facilities.map((facility) => (
                  <label
                    className="flex items-start gap-3 rounded-xl border border-[#eeece6] px-3 py-3 text-sm text-[#59635f]"
                    key={facility.id}
                  >
                    <input
                      checked={form.facilityIds.includes(facility.id)}
                      className="mt-0.5 accent-[#17252d]"
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          facilityIds: event.target.checked
                            ? [...current.facilityIds, facility.id]
                            : current.facilityIds.filter(
                                (id) => id !== facility.id
                              ),
                        }))
                      }
                      type="checkbox"
                    />
                    <span>
                      <span className="block font-medium text-[#17252d]">
                        {facility.name}
                      </span>
                      {facility.description && (
                        <span className="mt-1 block text-xs text-[#858b85]">
                          {facility.description}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>

          {editingRoomId &&
            (rooms.find((room) => room.id === editingRoomId)?.bookingCount ??
              0) > 0 && (
              <p className="mt-4 text-xs leading-5 text-[#747b77]">
                Kamar ini memiliki riwayat booking; nomor dan tipe tidak dapat
                diedit.
              </p>
            )}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              className="inline-flex h-11 items-center justify-center rounded-full border border-[#e5e1d8] px-5 text-sm font-semibold text-[#59635f]"
              onClick={() => {
                setIsFormOpen(false);
                setEditingRoomId(null);
                setForm(emptyForm);
              }}
              type="button"
            >
              Batal
            </button>
            <button
              className="inline-flex h-11 items-center justify-center rounded-full bg-[#17252d] px-5 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Menyimpan..." : "Simpan kamar"}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="grid gap-4" aria-label="Memuat data kamar">
          {[1, 2].map((item) => (
            <div
              className="h-48 animate-pulse rounded-[1.5rem] bg-[#eae7df]"
              key={item}
            />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#d9d4c8] bg-white px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-[#17252d]">
            Belum ada kamar
          </h2>
          <p className="mt-2 text-sm text-[#747b77]">
            Tambahkan data kamar untuk menampilkannya di katalog.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {rooms.map((room) => (
            <article
              className="grid gap-5 rounded-[1.5rem] border border-[#e9e5db] bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6"
              key={room.id}
            >
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-serif text-2xl text-[#17252d]">
                    Kamar {room.roomNumber}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      room.status === "available"
                        ? "bg-[#edf4ed] text-[#496d4d]"
                        : "bg-[#f5f0e7] text-[#806333]"
                    }`}
                  >
                    {room.status
                      ? roomStatusLabels[room.status]
                      : "Status belum diatur"}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-[#59635f]">
                  {room.roomType}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#747b77]">
                  <span>{formatPrice(room.price)} / malam</span>
                  <span>Kapasitas {room.capacity} tamu</span>
                  <span>{room.bookingCount} booking terkait</span>
                </div>
                {room.description && (
                  <p className="mt-3 text-sm leading-6 text-[#747b77]">
                    {room.description}
                  </p>
                )}
                {room.facilities.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {room.facilities.map((facility) => (
                      <li
                        className="rounded-full bg-[#f4f1e9] px-3 py-1 text-[0.65rem] text-[#74603e]"
                        key={facility}
                      >
                        {facility}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                <button
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#e5e1d8] px-4 text-xs font-semibold text-[#59635f] transition hover:border-[#c7a86a] hover:text-[#17252d]"
                  onClick={() => startEdit(room)}
                  type="button"
                >
                  Edit kamar
                </button>
                <button
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#d9c2bd] px-4 text-xs font-semibold text-[#9c3d32] transition hover:bg-[#fbefed] disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={room.bookingCount > 0 || busyRoomId !== null}
                  onClick={() => void removeRoom(room)}
                  title={
                    room.bookingCount > 0
                      ? "Kamar yang memiliki riwayat booking tidak dapat dihapus."
                      : undefined
                  }
                  type="button"
                >
                  {busyRoomId === room.id ? "Menghapus..." : "Hapus"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
