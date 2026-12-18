
import { create } from "zustand";

interface BookingState {
  selectedRoomId: number | null;
  checkIn: string;
  checkOut: string;
  guestCount: number;

  setSelectedRoom: (roomId: number | null) => void;
  setCheckIn: (date: string) => void;
  setCheckOut: (date: string) => void;
  setGuestCount: (count: number) => void;
  resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  selectedRoomId: null,
  checkIn: "",
  checkOut: "",
  guestCount: 1,

  setSelectedRoom: (roomId) => set({ selectedRoomId: roomId }),
  setCheckIn: (date) => set({ checkIn: date }),
  setCheckOut: (date) => set({ checkOut: date }),
  setGuestCount: (count) => set({ guestCount: count }),

  resetBooking: () =>
    set({
      selectedRoomId: null,
      checkIn: "",
      checkOut: "",
      guestCount: 1,
    }),
}));
