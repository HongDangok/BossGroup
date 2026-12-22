-- V5: khóa/mở khóa tài khoản và bộ đếm đăng nhập.
ALTER TABLE users ADD COLUMN login_count integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN last_login_at timestamptz;
