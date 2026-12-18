
export type RoomStatus = "available" | "occupied" | "maintenance";

export interface Room {
  id: number;
  room_number: string;
  room_type_id: number | null;
  room_type?: string | null;
  price: number;
  capacity: number;
  description: string | null;
  status: RoomStatus | null;
  facilities: string[];
}

export interface RoomType {
  id: number;
  type_name: string;
  description: string | null;
  base_price: number;
  capacity: number;
}
