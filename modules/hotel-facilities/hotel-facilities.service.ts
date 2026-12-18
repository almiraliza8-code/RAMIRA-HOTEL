import { prisma } from "@/lib/prisma";

export async function getHotelFacilities() {
  const facilities = await prisma.hotel_facilities.findMany({
    orderBy: [{ sort_order: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      image_url: true,
    },
  });

  return facilities.map((facility) => ({
    id: facility.id,
    name: facility.name,
    description: facility.description,
    image: facility.image_url,
  }));
}
