CREATE TABLE IF NOT EXISTS hotel_facilities (
  id int NOT NULL AUTO_INCREMENT,
  name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  description varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  image_url varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY hotel_facility_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
