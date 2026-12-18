const roomTypeImages = {
  standard: "/images/rooms/standard.jpg",
  deluxe: "/images/rooms/deluxe.jpg",
  suite: "/images/rooms/suite.jpg",
} as const;

export function getRoomTypeImage(roomType: string | null | undefined) {
  const normalizedType = roomType?.toLowerCase() ?? "";

  if (normalizedType.includes("suite")) {
    return roomTypeImages.suite;
  }
  if (normalizedType.includes("deluxe")) {
    return roomTypeImages.deluxe;
  }
  return roomTypeImages.standard;
}
