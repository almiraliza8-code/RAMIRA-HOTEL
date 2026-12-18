
"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";

const loginResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z
    .object({
      role: z.enum(["admin", "manager", "petugas"]),
    })
    .optional(),
});

export default function AdminLoginForm() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitStage, setSubmitStage] = useState<
    "idle" | "checking" | "redirecting"
  >("idle");
  const isSubmitting = submitStage !== "idle";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitStage("checking");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        signal: controller.signal,
        body: JSON.stringify({ identifier, password }),
      });

      const payload: unknown = await response.json();
      const parsed = loginResponseSchema.safeParse(payload);

      if (!parsed.success) {
        throw new Error("Respons login tidak dapat diproses.");
      }

      if (!response.ok || !parsed.data.success || !parsed.data.data) {
        throw new Error(parsed.data.message ?? "Login gagal.");
      }

      const dashboardByRole = {
        admin: "/admin",
        manager: "/manager",
        petugas: "/petugas",
      } as const;
      setSubmitStage("redirecting");
      window.location.replace(dashboardByRole[parsed.data.data.role]);
    } catch (loginError) {
      setError(
        loginError instanceof DOMException && loginError.name === "AbortError"
          ? "Waktu login habis. Periksa koneksi Anda lalu coba lagi."
          : loginError instanceof TypeError
            ? "Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi."
            : loginError instanceof Error
              ? loginError.message
              : "Terjadi kesalahan saat login."
      );
      setSubmitStage("idle");
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return (
    <form
      aria-busy={isSubmitting}
      className="grid gap-5"
      onSubmit={handleSubmit}
    >
      <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
        Username atau email
        <input
          autoComplete="username"
          className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
          maxLength={100}
          onChange={(event) => setIdentifier(event.target.value)}
          required
          value={identifier}
        />
      </label>

      <label className="grid gap-2 text-xs font-semibold text-[#626c66]">
        Password
        <input
          autoComplete="current-password"
          className="h-12 rounded-xl border border-[#e6e2d9] bg-[#fbfaf7] px-3 text-sm font-normal text-[#17252d] outline-none focus:border-[#b18d50] focus:ring-2 focus:ring-[#b18d50]/20"
          maxLength={128}
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />
      </label>

      {error && (
        <p
          className="rounded-xl bg-[#fbefed] px-4 py-3 text-sm text-[#9c3d32]"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        className="inline-flex h-12 items-center justify-center rounded-full bg-[#17252d] px-5 text-sm font-semibold text-white transition hover:bg-[#263b44] disabled:cursor-wait disabled:bg-[#263b44]"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting && (
          <span
            aria-hidden="true"
            className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
          />
        )}
        <span aria-live="polite">
          {submitStage === "checking"
            ? "Memeriksa akun..."
            : submitStage === "redirecting"
              ? "Membuka dashboard..."
              : "Masuk ke panel"}
        </span>
      </button>
    </form>
  );
}
