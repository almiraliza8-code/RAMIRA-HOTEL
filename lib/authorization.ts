import type { StaffRole } from "@/lib/session";

export function canManageRoomsAndFacilities(role: StaffRole) {
  return role === "admin";
}

export function canReviewPayments(role: StaffRole) {
  return role === "admin" || role === "petugas";
}

export function canUpdateBookingStatus(role: StaffRole) {
  return role === "admin";
}
