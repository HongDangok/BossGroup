-- V4: đăng ký tài khoản công khai — tài khoản tự đăng ký chờ admin duyệt trước khi dùng được.
ALTER TABLE users ADD COLUMN pending_approval boolean NOT NULL DEFAULT false;
