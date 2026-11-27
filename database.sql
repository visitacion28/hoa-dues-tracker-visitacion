-- HOA Dues Tracker - database.sql
-- Do NOT add CREATE DATABASE or USE lines

DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS dues;
DROP TABLE IF EXISTS lots;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('treasurer', 'homeowner') NOT NULL DEFAULT 'homeowner'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE lots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  block VARCHAR(20) NOT NULL,
  lot VARCHAR(20) NOT NULL,
  owner VARCHAR(100) NOT NULL,
  user_id INT NULL,
  status ENUM('occupied', 'vacant') NOT NULL DEFAULT 'occupied',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE dues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  month VARCHAR(7) NOT NULL,
  monthly_amount DECIMAL(10,2) NOT NULL,
  description TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lot_id INT NOT NULL,
  due_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  method VARCHAR(20) NOT NULL DEFAULT 'cash',
  FOREIGN KEY (lot_id) REFERENCES lots(id) ON DELETE CASCADE,
  FOREIGN KEY (due_id) REFERENCES dues(id) ON DELETE CASCADE,
  UNIQUE KEY unique_lot_due (lot_id, due_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Sample data: password for all is "password123"
INSERT INTO users (name, email, password, role) VALUES
('Juan Treasurer', 'treasurer@hoa.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'treasurer'),
('Maria Santos', 'maria@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'homeowner'),
('Jose Reyes', 'jose@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'homeowner');

INSERT INTO lots (block, lot, owner, user_id, status) VALUES
('Block 1', 'Lot 5', 'Maria Santos', 2, 'occupied'),
('Block 1', 'Lot 6', 'Jose Reyes', 3, 'occupied');

INSERT INTO dues (month, monthly_amount, description) VALUES
('2026-09', 500.00, 'September 2026 monthly dues'),
('2026-10', 500.00, 'October 2026 monthly dues'),
('2026-11', 500.00, 'November 2026 monthly dues');

INSERT INTO payments (lot_id, due_id, amount, payment_date, method) VALUES
(1, 1, 500.00, '2026-09-05', 'cash'),
(1, 2, 500.00, '2026-10-05', 'gcash');