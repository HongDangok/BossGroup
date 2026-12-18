-- V2: dữ liệu nền — tenant HQ, vai trò/quyền, 5 loại sản phẩm, cấp đại lý,
-- bảng giá mặc định và danh mục kính/panel/phụ kiện phổ biến (giá để 0, chờ nhập bảng giá thật).

INSERT INTO tenants (code, name, kind)
VALUES ('HQ', 'BOSSGROUP - Trụ sở chính', 'BRANCH')
ON CONFLICT (code) DO NOTHING;

INSERT INTO dealer_levels (code, name, discount_percent, sort_order) VALUES
    ('STANDARD', 'Khách lẻ', 0, 0),
    ('DEALER_1', 'Đại lý cấp 1', 10, 1),
    ('DEALER_2', 'Đại lý cấp 2', 5, 2)
ON CONFLICT (code) DO NOTHING;

INSERT INTO roles (code, name, description) VALUES
    ('ADMIN', 'Quản trị hệ thống', 'Toàn quyền'),
    ('SALES', 'Kinh doanh', 'Báo giá, khách hàng'),
    ('TECHNICAL', 'Kỹ thuật', 'Danh mục và rule bóc tách'),
    ('FACTORY', 'Xưởng sản xuất', 'Lệnh sản xuất, cắt nhôm'),
    ('WAREHOUSE', 'Kho', 'Tồn kho, mua hàng'),
    ('ACCOUNTANT', 'Kế toán', 'Báo cáo, quyết toán'),
    ('DEALER_ADMIN', 'Quản trị đại lý', 'Cổng đại lý'),
    ('DEALER_STAFF', 'Nhân viên đại lý', 'Báo giá đại lý')
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, name) VALUES
    ('catalog.read', 'Xem danh mục'),
    ('catalog.write', 'Sửa danh mục'),
    ('rule.read', 'Xem rule bóc tách'),
    ('rule.write', 'Sửa rule bóc tách'),
    ('rule.sync', 'Đồng bộ rule từ file'),
    ('takeoff.create', 'Bóc tách'),
    ('quotation.read', 'Xem báo giá'),
    ('quotation.create', 'Lập báo giá'),
    ('quotation.approve', 'Duyệt chiết khấu báo giá'),
    ('order.read', 'Xem đơn hàng'),
    ('order.write', 'Tạo/điều chỉnh đơn hàng'),
    ('inventory.read', 'Xem kho'),
    ('inventory.write', 'Nhập/xuất kho'),
    ('report.read', 'Xem báo cáo'),
    ('admin.user', 'Quản trị người dùng')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.code = 'ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN
    ('catalog.read', 'rule.read', 'takeoff.create', 'quotation.read', 'quotation.create')
WHERE r.code = 'SALES'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN
    ('catalog.read', 'catalog.write', 'rule.read', 'rule.write', 'takeoff.create')
WHERE r.code = 'TECHNICAL'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN
    ('order.read', 'inventory.read')
WHERE r.code = 'FACTORY'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN
    ('inventory.read', 'inventory.write', 'report.read')
WHERE r.code = 'WAREHOUSE'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN
    ('quotation.read', 'report.read')
WHERE r.code = 'ACCOUNTANT'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON p.code IN
    ('catalog.read', 'takeoff.create', 'quotation.read', 'quotation.create', 'order.read')
WHERE r.code IN ('DEALER_ADMIN', 'DEALER_STAFF')
ON CONFLICT DO NOTHING;

INSERT INTO product_categories (code, name, unit_mode, sort_order) VALUES
    ('cua-di', 'Cửa đi', 'SET', 1),
    ('cua-so', 'Cửa sổ', 'SET', 2),
    ('vach-kinh-co-khung', 'Vách kính có khung', 'M2', 3),
    ('vach-kinh-khong-khung', 'Vách kính không khung', 'M2', 4),
    ('vach-nhom-khong-kinh', 'Vách nhôm không kính', 'M2', 5)
ON CONFLICT (code) DO NOTHING;

INSERT INTO glass_types (code, name, kind, thickness, price_per_m2, active) VALUES
    ('KINH_CANH', 'Kính cánh', 'DAN', 8.38, 0, true),
    ('KINH_VACH', 'Kính vách', 'DAN', 8.38, 0, true),
    ('KINH_FIX', 'Kính fix', 'DAN', 8.38, 0, true),
    ('KINH_CUONG_LUC_10', 'Kính cường lực 10mm', 'CUONG_LUC', 10, 0, true),
    ('KINH_CUONG_LUC_12', 'Kính cường lực 12mm', 'CUONG_LUC', 12, 0, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO panel_types (code, name, thickness, color, price_per_m2, active) VALUES
    ('PANEL_NHOM', 'Panel nhôm', 3, 'Xám', 0, true),
    ('LAM_NHOM', 'Lam nhôm', 2, 'Xám', 0, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO accessories (code, name, accessory_group, unit, price, active) VALUES
    ('TAY_NAM_DA_DIEM', 'Tay nắm đa điểm KinLong', 'ALUMINUM', 'cái', 0, true),
    ('THANH_DA_DIEM_1000', 'Thanh đa điểm 1000 KinLong', 'ALUMINUM', 'cái', 0, true),
    ('BANH_XE_DOI', 'Bánh xe đôi KinLong', 'ALUMINUM', 'bộ', 0, true),
    ('BAN_LE', 'Bản lề', 'ALUMINUM', 'cái', 0, true),
    ('TAY_NAM', 'Tay nắm', 'ALUMINUM', 'cái', 0, true),
    ('KHOA_DA_DIEM', 'Khoá đa điểm', 'ALUMINUM', 'bộ', 0, true),
    ('KEP_U', 'Kẹp U inox', 'INOX', 'cái', 0, true),
    ('KEP_L', 'Kẹp L inox', 'INOX', 'cái', 0, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO price_lists (tenant_id, code, name, dealer_level, effective_from, active)
SELECT t.id, 'BANG_GIA_2026', 'Bảng giá 2026', NULL, DATE '2026-01-01', true
FROM tenants t WHERE t.code = 'HQ'
ON CONFLICT (tenant_id, code) DO NOTHING;
