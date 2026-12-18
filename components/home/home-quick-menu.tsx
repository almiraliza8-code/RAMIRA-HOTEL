import { connection } from "next/server";
import { getCurrentCustomer, getCurrentStaff } from "@/lib/session";
import HomeQuickMenuClient, {
  type NavigationRole,
} from "@/components/home/home-quick-menu-client";

export default async function HomeQuickMenu() {
  await connection();

  let role: NavigationRole;
  try {
    const staff = await getCurrentStaff();
    if (staff) {
      role = staff.role;
    } else {
      const customer = await getCurrentCustomer();
      role = customer ? "customer" : "guest";
    }
  } catch (error) {
    console.error("Resolve homepage navigation role error:", error);
    role = "unavailable";
  }

  return <HomeQuickMenuClient role={role} />;
}

export function HomeQuickMenuFallback() {
  return (
    <button
      aria-label="Memuat menu navigasi"
      className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-[#17252d]/25 text-white opacity-70"
      disabled
      type="button"
    >
      <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
        <path
          d="M4 7h16M4 12h16M4 17h16"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.6"
        />
      </svg>
    </button>
  );
}
