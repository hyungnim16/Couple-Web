-- Import this in InfinityFree -> phpMyAdmin (or the MySQL panel).
-- Angelo and Kiarah database schema.

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(190) UNIQUE NOT NULL,
  email         VARCHAR(190) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS memories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  image_path  VARCHAR(255) NOT NULL,
  image_url   VARCHAR(255) NOT NULL,
  title       VARCHAR(200) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  memory_date DATE NOT NULL,
  is_favorite TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_memories_user (user_id),
  INDEX idx_memories_date (memory_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;