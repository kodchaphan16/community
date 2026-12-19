-- Migration: เพิ่มตารางเก็บสินค้าที่อยู่ระหว่างการผลิต (in_progress / completed)
-- ไม่แก้ไขตารางเดิมของระบบ

CREATE TABLE IF NOT EXISTS `production_batches` (
  `id` int NOT NULL AUTO_INCREMENT,
  `organization_id` int NOT NULL,
  `product_id` int NOT NULL,
  `quantity` int NOT NULL,
  `status` enum('in_progress','completed') COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'in_progress',
  `note` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `finished_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pb_org_status` (`organization_id`, `status`),
  KEY `idx_pb_product` (`product_id`),
  CONSTRAINT `fk_pb_org` FOREIGN KEY (`organization_id`) REFERENCES `organizations` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pb_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
