USE hotel_booking;

INSERT INTO room_types (type_name, description, base_price, capacity)
SELECT seed.type_name, seed.description, seed.base_price, seed.capacity
FROM (
  SELECT 'Standard' AS type_name, 'Kamar standar' AS description, 300000.00 AS base_price, 2 AS capacity
  UNION ALL
  SELECT 'Deluxe', 'Kamar deluxe', 450000.00, 2
  UNION ALL
  SELECT 'Suite', 'Kamar suite', 750000.00, 4
) AS seed
WHERE NOT EXISTS (
  SELECT 1
  FROM room_types existing
  WHERE existing.type_name = seed.type_name
);

INSERT INTO rooms (room_number, room_type_id, room_type, price, capacity, description)
SELECT seed.room_number, room_types.id, room_types.type_name, seed.price, seed.capacity, seed.description
FROM (
  SELECT '101' AS room_number, 'Standard' AS type_name, 300000.00 AS price, 2 AS capacity, 'Kamar standar lantai 1' AS description
  UNION ALL
  SELECT '102', 'Standard', 300000.00, 2, 'Kamar standar lantai 1'
  UNION ALL
  SELECT '103', 'Standard', 300000.00, 2, 'Kamar standar lantai 1'
  UNION ALL
  SELECT '104', 'Standard', 300000.00, 2, 'Kamar standar lantai 1'
  UNION ALL
  SELECT '105', 'Standard', 300000.00, 2, 'Kamar standar lantai 1'
  UNION ALL
  SELECT '106', 'Standard', 300000.00, 2, 'Kamar standar lantai 1'
  UNION ALL
  SELECT '201', 'Deluxe', 450000.00, 2, 'Kamar deluxe lantai 2'
  UNION ALL
  SELECT '202', 'Deluxe', 450000.00, 2, 'Kamar deluxe lantai 2'
  UNION ALL
  SELECT '203', 'Deluxe', 450000.00, 2, 'Kamar deluxe lantai 2'
  UNION ALL
  SELECT '204', 'Deluxe', 450000.00, 2, 'Kamar deluxe lantai 2'
  UNION ALL
  SELECT '205', 'Deluxe', 450000.00, 2, 'Kamar deluxe lantai 2'
  UNION ALL
  SELECT '301', 'Suite', 750000.00, 4, 'Suite lantai 3'
  UNION ALL
  SELECT '302', 'Suite', 750000.00, 4, 'Suite lantai 3'
  UNION ALL
  SELECT '303', 'Suite', 750000.00, 4, 'Suite lantai 3'
  UNION ALL
  SELECT '304', 'Suite', 750000.00, 4, 'Suite lantai 3'
  UNION ALL
  SELECT '305', 'Suite', 750000.00, 4, 'Suite lantai 3'
) AS seed
INNER JOIN room_types
  ON room_types.type_name = seed.type_name
WHERE NOT EXISTS (
  SELECT 1
  FROM rooms existing
  WHERE existing.room_number = seed.room_number
);

INSERT INTO hotel_facilities (name, description, image_url, sort_order)
SELECT seed.name, seed.description, seed.image_url, seed.sort_order
FROM (
  SELECT
    'Kolam renang dengan pemandangan' AS name,
    'Bersantai sambil menikmati suasana yang menenangkan.' AS description,
    'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1400&q=85' AS image_url,
    1 AS sort_order
  UNION ALL
  SELECT
    'Makan siang istimewa',
    'Nikmati hidangan pilihan dalam suasana yang nyaman.',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1400&q=85',
    2
  UNION ALL
  SELECT
    'Restoran',
    'Tempat berkumpul dan menikmati sajian bersama.',
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85',
    3
  UNION ALL
  SELECT
    'Kafe dan tempat jajan',
    'Singgah untuk kopi, minuman, dan camilan.',
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=85',
    4
  UNION ALL
  SELECT
    'Taman hotel',
    'Ruang hijau untuk berjalan santai dan menikmati udara segar.',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=85',
    5
) AS seed
WHERE NOT EXISTS (
  SELECT 1
  FROM hotel_facilities existing
  WHERE existing.name = seed.name
);
