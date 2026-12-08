-- LabTrack MySQL schema
-- Import once in phpMyAdmin (or: mysql -u USER -p DB < database.sql)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(64) PRIMARY KEY,
  setting_value TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('professor_code', 'PROF-2026'),
  ('allowed_email_domain', '')
ON DUPLICATE KEY UPDATE setting_key = setting_key;

CREATE TABLE IF NOT EXISTS profiles (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  first_name VARCHAR(100) NOT NULL DEFAULT '',
  last_name VARCHAR(100) NOT NULL DEFAULT '',
  role ENUM('student', 'professor', 'admin') NOT NULL DEFAULT 'student',
  google_id VARCHAR(64) NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(64) PRIMARY KEY,
  type VARCHAR(40) NOT NULL,
  at_time DATETIME(3) NOT NULL,
  student_id CHAR(36) NULL,
  created_by CHAR(36) NULL,
  data_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX events_at_idx (at_time),
  CONSTRAINT fk_events_student FOREIGN KEY (student_id) REFERENCES profiles(id) ON DELETE SET NULL,
  CONSTRAINT fk_events_creator FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Databases imported before the admin role existed.
ALTER TABLE profiles MODIFY role ENUM('student', 'professor', 'admin') NOT NULL DEFAULT 'student';

SET FOREIGN_KEY_CHECKS = 1;

-- Starter accounts (password for all: demo1234).
-- IMPORTANT: sign in as admin@uni-pr.edu right after installing and change its password
-- in the Admin panel. Professor code default: PROF-2026 (also changeable there).
INSERT INTO profiles (id, email, password_hash, first_name, last_name, role) VALUES
  ('00000000-0000-4000-8000-000000000000', 'admin@uni-pr.edu', '$2b$10$xYn8O1w.6rCpmpNIBLnGj.T9QLXZXkTDjLI/LwGCIIHes1URP/Y56', 'Admin', 'Sistemi', 'admin'),
  ('11111111-1111-4111-8111-111111111111', 'profesoresha@uni-pr.edu', '$2b$10$xYn8O1w.6rCpmpNIBLnGj.T9QLXZXkTDjLI/LwGCIIHes1URP/Y56', 'Profesoresha', 'Demo', 'professor'),
  ('22222222-2222-4222-8222-222222222222', 'jeta.krasniqi@uni-pr.edu', '$2b$10$xYn8O1w.6rCpmpNIBLnGj.T9QLXZXkTDjLI/LwGCIIHes1URP/Y56', 'Jeta', 'Krasniqi', 'student'),
  ('33333333-3333-4333-8333-333333333333', 'armele.thaci@uni-pr.edu', '$2b$10$xYn8O1w.6rCpmpNIBLnGj.T9QLXZXkTDjLI/LwGCIIHes1URP/Y56', 'Armelë', 'Thaçi', 'student'),
  ('44444444-4444-4444-8444-444444444444', 'gjergj.cuni@uni-pr.edu', '$2b$10$xYn8O1w.6rCpmpNIBLnGj.T9QLXZXkTDjLI/LwGCIIHes1URP/Y56', 'Gjergj', 'Çuni', 'student')
ON DUPLICATE KEY UPDATE email = VALUES(email);
