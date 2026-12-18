"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { adminFacilityInputSchema } from "@/modules/admin/rooms.validation";

type Facility = {
  id: number;
  name: string;
  description: string | null;
  roomCount: number;
};
const mutationResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

export default function AdminFacilityManager({
  facilities,
  onChanged,
}: {
  facilities: Facility[];
  onChanged: () => void;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function startCreate() {
    setEditingId(null);
    setName("");
    setDescription("");
    setError(null);
    setNotice(null);
    setIsOpen(true);
  }

  function startEdit(facility: Facility) {
    setEditingId(facility.id);
    setName(facility.name);
    setDescription(facility.description ?? "");
    setError(null);
    setNotice(null);
    setIsOpen(true);
  }

  async function saveFacility(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsedInput = adminFacilityInputSchema.safeParse({
      name,
      description,
    });
    if (!parsedInput.success) {
      setError(
        parsedInput.error.issues[0]?.message ?? "Periksa kembali data fasilitas."
      );
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/admin/facilities/${editingId}` : "/api/admin/facilities",
        {
          method: editingId ? "PATCH" : "POST",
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
        throw new Error("Respons penyimpanan fasilitas tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Fasilitas gagal disimpan.");
      }

      setNotice(parsed.data.message ?? "Fasilitas berhasil disimpan.");
      setIsOpen(false);
      setEditingId(null);
      setName("");
      setDescription("");
      onChanged();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Terjadi kesalahan saat menyimpan fasilitas."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeFacility(facility: Facility) {
    if (facility.roomCount > 0) {
      setError("Fasilitas harus dilepas dari semua kamar sebelum dihapus.");
      return;
    }
    if (
      !window.confirm(
        `Hapus fasilitas "${facility.name}"? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    setError(null);
    setNotice(null);
    setBusyId(facility.id);
    try {
      const response = await fetch(`/api/admin/facilities/${facility.id}`, {
        method: "DELETE",
      });
      const payload: unknown = await response.json();
      const parsed = mutationResponseSchema.safeParse(payload);

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!parsed.success) {
        throw new Error("Respons penghapusan fasilitas tidak dapat diproses.");
      }
      if (!response.ok || !parsed.data.success) {
        throw new Error(parsed.data.message ?? "Fasilitas gagal dihapus.");
      }

      setNotice(parsed.data.message ?? "Fasilitas berhasil dihapus.");
      onChanged();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Terjadi kesalahan saat menghapus fasilitas."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mb-7 rounded-[1.5rem] border border-[#e9e5db] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9b783e]">
            Data fasilitas
          </p>
          <h2 className="mt-1 font-serif text-2xl text-[#17252d]">
            Kelola fasilitas kamar
          </h2>
        </div>
        <button
          className="inline-flex h-10 items-center justify-center rounded-full border border-[#d6c6a5] px-4 text-xs font-semibold text-[#725a31] transition hover:bg-[#f7f3e9]"
          onClick={startCreate}
          type="button"
        >
          Tambah fasilitas
        </button>
      </div>

      {error && (
        <p
          className="mt-4 rounded-xl bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
          role="alert"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          className="mt-4 rounded-xl border border-[#cbdcc9] bg-[#f0f6ef] px-4 py-3 text-sm text-[#496d4d]"
          role="status"
        >
          {notice}
        </p>
      )}

      {isOpen && (
        <form
          className="mt-5 grid gap-3 rounded-xl bg-[#fbfaf7] p-4 sm:grid-cols-[1fr_1.5fr_auto_auto] sm:items-end"
          onSubmit={(event) => void saveFacility(event)}
        >
          <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
            Nama fasilitas
            <input
              className="h-10 rounded-lg border border-[#e6e2d9] bg-white px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50]"
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </label>
          <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
            Deskripsi singkat (opsional)
            <input
              className="h-10 rounded-lg border border-[#e6e2d9] bg-white px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50]"
              maxLength={255}
              onChange={(event) => setDescription(event.target.value)}
              value={description}
            />
          </label>
          <button
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#17252d] px-4 text-xs font-semibold text-white disabled:opacity-60"
            disabled={isSaving}
            type="submit"
          >
            {isSaving ? "Menyimpan..." : editingId ? "Simpan" : "Tambah"}
          </button>
          <button
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#e5e1d8] px-4 text-xs font-semibold text-[#59635f]"
            onClick={() => {
              setIsOpen(false);
              setEditingId(null);
              setName("");
              setDescription("");
            }}
            type="button"
          >
            Batal
          </button>
        </form>
      )}

      {facilities.length === 0 ? (
        <p className="mt-5 text-sm text-[#747b77]">
          Belum ada fasilitas. Tambahkan fasilitas yang memang tersedia di
          hotel.
        </p>
      ) : (
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {facilities.map((facility) => (
            <li
              className="flex items-center justify-between gap-3 rounded-xl border border-[#eeece6] px-4 py-3"
              key={facility.id}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#17252d]">
                  {facility.name}
                </p>
                <p className="mt-1 truncate text-xs text-[#858b85]">
                  {facility.description
                    ? `${facility.description} · `
                    : ""}
                  {facility.roomCount} kamar memakai fasilitas ini
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  className="text-xs font-semibold text-[#806333] hover:text-[#17252d]"
                  onClick={() => startEdit(facility)}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="text-xs font-semibold text-[#9c3d32] disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={facility.roomCount > 0 || busyId !== null}
                  onClick={() => void removeFacility(facility)}
                  title={
                    facility.roomCount > 0
                      ? "Lepas fasilitas dari semua kamar sebelum menghapus."
                      : undefined
                  }
                  type="button"
                >
                  {busyId === facility.id ? "..." : "Hapus"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
