import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { getRoomTypeImage } from "@/modules/rooms/room-images";
import type { Room } from "@/modules/rooms/rooms.types";
import { getAllRooms } from "@/services/rooms.service";
import RoomSearch from "@/components/home/room-search";
import HomeQuickMenu, {
  HomeQuickMenuFallback,
} from "@/components/home/home-quick-menu";

const heroImage =
  "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=2200&q=88";

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M7 17 17 7M7 7h10v10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M4.5 12h15m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  const nameClass = light ? "text-white" : "text-[#14212b]";
  const taglineClass = light ? "text-white/60" : "text-[#7b817e]";
