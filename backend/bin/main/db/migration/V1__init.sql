-- V1: schema nền cho IAM, danh mục, rule, giá, bóc tách, báo giá.
-- Quy ước: UUID PK, tenant_id trên bảng nghiệp vụ, audit + optimistic lock.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- ============================ IAM ============================

CREATE TABLE tenants (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code            varchar(50)  NOT NULL UNIQUE,
    name            varchar(200) NOT NULL,
    kind            varchar(20)  NOT NULL CHECK (kind IN ('BRANCH', 'DEALER')),
    dealer_level    varchar(50),
    active          boolean      NOT NULL DEFAULT true,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz,
    created_by      varchar(100),
    updated_by      varchar(100),
    version         bigint       NOT NULL DEFAULT 0
);

CREATE TABLE users (
    id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id             uuid         NOT NULL REFERENCES tenants (id),
    username              varchar(100) NOT NULL UNIQUE,
    email                 varchar(200),
    password_hash         varchar(255) NOT NULL,
    display_name          varchar(200),
    active                boolean      NOT NULL DEFAULT true,
    must_change_password  boolean      NOT NULL DEFAULT false,
    created_at            timestamptz  NOT NULL DEFAULT now(),
    updated_at            timestamptz,
    created_by            varchar(100),
    updated_by            varchar(100),
    version               bigint       NOT NULL DEFAULT 0
);
CREATE INDEX idx_users_tenant ON users (tenant_id);

CREATE TABLE roles (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        varchar(50)  NOT NULL UNIQUE,
    name        varchar(100) NOT NULL,
    description varchar(255),
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz,
    created_by  varchar(100),
    updated_by  varchar(100),
    version     bigint       NOT NULL DEFAULT 0
);

CREATE TABLE permissions (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code        varchar(100) NOT NULL UNIQUE,
    name        varchar(150) NOT NULL,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz,
    created_by  varchar(100),
    updated_by  varchar(100),
    version     bigint       NOT NULL DEFAULT 0
);

CREATE TABLE role_permissions (
    role_id       uuid NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    permission_id uuid NOT NULL REFERENCES permissions (id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role_id uuid NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE refresh_tokens (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           uuid         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash        varchar(64)  NOT NULL UNIQUE,
    expires_at        timestamptz  NOT NULL,
    revoked_at        timestamptz,
    replaced_by_token uuid,
    user_agent        varchar(400),
    ip                varchar(64),
    created_at        timestamptz  NOT NULL DEFAULT now(),
    updated_at        timestamptz,
    created_by        varchar(100),
    updated_by        varchar(100),
    version           bigint       NOT NULL DEFAULT 0
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);

CREATE TABLE audit_logs (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   uuid,
    actor       varchar(100),
    action      varchar(100) NOT NULL,
    entity_type varchar(100) NOT NULL,
    entity_id   varchar(100),
    old_value   jsonb,
    new_value   jsonb,
    ip          varchar(64),
    user_agent  varchar(400),
    occurred_at timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_tenant_time ON audit_logs (tenant_id, occurred_at DESC);

CREATE TABLE dealer_levels (
    code             varchar(50) PRIMARY KEY,
    name             varchar(100) NOT NULL,
    discount_percent numeric(5, 2) NOT NULL DEFAULT 0,
    sort_order       int          NOT NULL DEFAULT 0
);

-- ============================ CATALOG ============================

CREATE TABLE brands (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code       varchar(50)  NOT NULL UNIQUE,
    name       varchar(200) NOT NULL,
    sort_order int          NOT NULL DEFAULT 0,
    active     boolean      NOT NULL DEFAULT true,
    created_at timestamptz  NOT NULL DEFAULT now(),
    updated_at timestamptz,
    created_by varchar(100),
    updated_by varchar(100),
    version    bigint       NOT NULL DEFAULT 0
);

CREATE TABLE door_systems (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id           uuid         NOT NULL REFERENCES brands (id),
    code               varchar(50)  NOT NULL UNIQUE,
    name               varchar(200) NOT NULL,
    aluminum_thickness numeric(6, 2),
    cut_angle          int,
    bar_length_mm      int,
    active             boolean      NOT NULL DEFAULT true,
    created_at         timestamptz  NOT NULL DEFAULT now(),
    updated_at         timestamptz,
    created_by         varchar(100),
    updated_by         varchar(100),
    version            bigint       NOT NULL DEFAULT 0
);

CREATE TABLE system_variants (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    door_system_id     uuid         NOT NULL REFERENCES door_systems (id),
    code               varchar(50)  NOT NULL UNIQUE,
    name               varchar(200) NOT NULL,
    rule_dir           varchar(100) NOT NULL UNIQUE,
    bar_length_mm      int,
    cut_angle          int,
    glass_thickness    numeric(6, 2),
    aluminum_thickness numeric(6, 2),
    active             boolean      NOT NULL DEFAULT true,
    created_at         timestamptz  NOT NULL DEFAULT now(),
    updated_at         timestamptz,
    created_by         varchar(100),
    updated_by         varchar(100),
    version            bigint       NOT NULL DEFAULT 0
);

CREATE TABLE product_categories (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code       varchar(50)  NOT NULL UNIQUE,
    name       varchar(150) NOT NULL,
    unit_mode  varchar(20)  NOT NULL DEFAULT 'SET',
    sort_order int          NOT NULL DEFAULT 0,
    created_at timestamptz  NOT NULL DEFAULT now(),
    updated_at timestamptz,
    created_by varchar(100),
    updated_by varchar(100),
    version    bigint       NOT NULL DEFAULT 0
);

CREATE TABLE variant_categories (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id  uuid    NOT NULL REFERENCES system_variants (id) ON DELETE CASCADE,
    category_id uuid    NOT NULL REFERENCES product_categories (id),
    enabled     boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz,
    created_by  varchar(100),
    updated_by  varchar(100),
    version     bigint  NOT NULL DEFAULT 0,
    CONSTRAINT uq_variant_category UNIQUE (variant_id, category_id)
);

CREATE TABLE opening_types (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id  uuid        NOT NULL REFERENCES system_variants (id) ON DELETE CASCADE,
    category_id uuid        NOT NULL REFERENCES product_categories (id),
    code        varchar(80) NOT NULL,
    name        varchar(200) NOT NULL,
    rule_code   varchar(80),
    active      boolean     NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz,
    created_by  varchar(100),
    updated_by  varchar(100),
    version     bigint      NOT NULL DEFAULT 0,
    CONSTRAINT uq_opening_type UNIQUE (variant_id, category_id, code)
);

CREATE TABLE profiles (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id   uuid         NOT NULL REFERENCES system_variants (id) ON DELETE CASCADE,
    code         varchar(100) NOT NULL,
    name         varchar(200) NOT NULL,
    role         varchar(50),
    weight_per_m numeric(10, 4),
    price_per_m  numeric(18, 2),
    color        varchar(50),
    active       boolean      NOT NULL DEFAULT true,
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_at   timestamptz,
    created_by   varchar(100),
    updated_by   varchar(100),
    version      bigint       NOT NULL DEFAULT 0,
    CONSTRAINT uq_profile_variant_code UNIQUE (variant_id, code)
);

CREATE TABLE glass_types (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code         varchar(100) NOT NULL UNIQUE,
    name         varchar(200) NOT NULL,
    kind         varchar(50),
    thickness    numeric(6, 2),
    price_per_m2 numeric(18, 2),
    max_width    int,
    max_height   int,
    active       boolean      NOT NULL DEFAULT true,
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_at   timestamptz,
    created_by   varchar(100),
    updated_by   varchar(100),
    version      bigint       NOT NULL DEFAULT 0
);

CREATE TABLE panel_types (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code         varchar(100) NOT NULL UNIQUE,
    name         varchar(200) NOT NULL,
    thickness    numeric(6, 2),
    color        varchar(50),
    price_per_m2 numeric(18, 2),
    active       boolean      NOT NULL DEFAULT true,
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_at   timestamptz,
    created_by   varchar(100),
    updated_by   varchar(100),
    version      bigint       NOT NULL DEFAULT 0
);

CREATE TABLE accessories (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code            varchar(100) NOT NULL UNIQUE,
    name            varchar(200) NOT NULL,
    accessory_group varchar(30)  NOT NULL DEFAULT 'ALUMINUM',
    unit            varchar(20)  NOT NULL DEFAULT 'cái',
    price           numeric(18, 2),
    active          boolean      NOT NULL DEFAULT true,
    created_at      timestamptz  NOT NULL DEFAULT now(),
    updated_at      timestamptz,
    created_by      varchar(100),
    updated_by      varchar(100),
    version         bigint       NOT NULL DEFAULT 0
);

-- ============================ RULE ============================

CREATE TABLE system_opening_rules (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id     uuid        NOT NULL REFERENCES system_variants (id) ON DELETE CASCADE,
    category_id    uuid        NOT NULL REFERENCES product_categories (id),
    opening_code   varchar(80) NOT NULL,
    code           varchar(80) NOT NULL,
    name           varchar(250) NOT NULL,
    rule_version   int         NOT NULL DEFAULT 1,
    effective_from date,
    content        jsonb       NOT NULL,
    content_hash   varchar(64) NOT NULL,
    active         boolean     NOT NULL DEFAULT true,
    synced_at      timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz,
    created_by     varchar(100),
    updated_by     varchar(100),
    version        bigint      NOT NULL DEFAULT 0,
    CONSTRAINT uq_system_opening_rule UNIQUE (variant_id, category_id, opening_code)
);

-- ============================ GIÁ ============================

CREATE TABLE price_lists (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id      uuid        NOT NULL REFERENCES tenants (id),
    code           varchar(50) NOT NULL,
    name           varchar(200) NOT NULL,
    dealer_level   varchar(50),
    effective_from date        NOT NULL,
    effective_to   date,
    active         boolean     NOT NULL DEFAULT true,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz,
    created_by     varchar(100),
    updated_by     varchar(100),
    version        bigint      NOT NULL DEFAULT 0,
    CONSTRAINT uq_price_list_tenant_code UNIQUE (tenant_id, code)
);

CREATE TABLE price_list_items (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     uuid        NOT NULL REFERENCES tenants (id),
    price_list_id uuid        NOT NULL REFERENCES price_lists (id) ON DELETE CASCADE,
    item_type     varchar(20) NOT NULL CHECK (item_type IN ('PROFILE', 'GLASS', 'PANEL', 'ACCESSORY', 'CONSUMABLE', 'LABOR')),
    item_code     varchar(100) NOT NULL,
    unit          varchar(20) NOT NULL,
    unit_price    numeric(18, 2) NOT NULL DEFAULT 0,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz,
    created_by    varchar(100),
    updated_by    varchar(100),
    version       bigint      NOT NULL DEFAULT 0,
    CONSTRAINT uq_price_list_item UNIQUE (price_list_id, item_type, item_code)
);

-- ============================ BÓC TÁCH & BÁO GIÁ ============================

CREATE TABLE takeoffs (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id  uuid        NOT NULL REFERENCES tenants (id),
    code       varchar(40) NOT NULL,
    title      varchar(250) NOT NULL,
    status     varchar(20) NOT NULL DEFAULT 'DRAFT',
    note       varchar(1000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz,
    created_by varchar(100),
    updated_by varchar(100),
    version    bigint      NOT NULL DEFAULT 0,
    CONSTRAINT uq_takeoff_tenant_code UNIQUE (tenant_id, code)
);
CREATE INDEX idx_takeoffs_tenant_time ON takeoffs (tenant_id, created_at DESC);

CREATE TABLE takeoff_items (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id  uuid         NOT NULL REFERENCES tenants (id),
    takeoff_id uuid         NOT NULL REFERENCES takeoffs (id) ON DELETE CASCADE,
    line_no    int          NOT NULL,
    variant    varchar(100) NOT NULL,
    category   varchar(50)  NOT NULL,
    opening    varchar(80)  NOT NULL,
    quantity   numeric(12, 3) NOT NULL DEFAULT 1,
    input      jsonb        NOT NULL,
    result     jsonb        NOT NULL,
    unit_cost  numeric(18, 2) NOT NULL DEFAULT 0,
    created_at timestamptz  NOT NULL DEFAULT now(),
    updated_at timestamptz,
    created_by varchar(100),
    updated_by varchar(100),
    version    bigint       NOT NULL DEFAULT 0
);
CREATE INDEX idx_takeoff_items_takeoff ON takeoff_items (takeoff_id);

CREATE TABLE quotations (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id        uuid        NOT NULL REFERENCES tenants (id),
    code             varchar(40) NOT NULL,
    customer_name    varchar(250) NOT NULL,
    customer_phone   varchar(50),
    customer_address varchar(500),
    status           varchar(20) NOT NULL DEFAULT 'DRAFT',
    vat_rate         numeric(5, 4) NOT NULL DEFAULT 0.08,
    discount_percent numeric(5, 2) NOT NULL DEFAULT 0,
    subtotal         numeric(18, 2) NOT NULL DEFAULT 0,
    discount_amount  numeric(18, 2) NOT NULL DEFAULT 0,
    vat_amount       numeric(18, 2) NOT NULL DEFAULT 0,
    total_amount     numeric(18, 2) NOT NULL DEFAULT 0,
    valid_until      date,
    notes            varchar(2000),
    snapshot         jsonb,
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz,
    created_by       varchar(100),
    updated_by       varchar(100),
    version          bigint      NOT NULL DEFAULT 0,
    CONSTRAINT uq_quotation_tenant_code UNIQUE (tenant_id, code)
);
CREATE INDEX idx_quotations_tenant_time ON quotations (tenant_id, created_at DESC);

CREATE TABLE quotation_items (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id     uuid         NOT NULL REFERENCES tenants (id),
    quotation_id  uuid         NOT NULL REFERENCES quotations (id) ON DELETE CASCADE,
    line_no       int          NOT NULL,
    description   varchar(500) NOT NULL,
    variant       varchar(100) NOT NULL,
    category      varchar(50)  NOT NULL,
    opening       varchar(80)  NOT NULL,
    quantity      numeric(12, 3) NOT NULL DEFAULT 1,
    unit_price    numeric(18, 2) NOT NULL DEFAULT 0,
    amount        numeric(18, 2) NOT NULL DEFAULT 0,
    input         jsonb        NOT NULL,
    bom           jsonb        NOT NULL,
    created_at    timestamptz  NOT NULL DEFAULT now(),
    updated_at    timestamptz,
    created_by    varchar(100),
    updated_by    varchar(100),
    version       bigint       NOT NULL DEFAULT 0
);
CREATE INDEX idx_quotation_items_quotation ON quotation_items (quotation_id);

CREATE TABLE document_counters (
    tenant_id  uuid        NOT NULL,
    doc_type   varchar(20) NOT NULL,
    year       int         NOT NULL,
    next_value bigint      NOT NULL DEFAULT 0,
    PRIMARY KEY (tenant_id, doc_type, year)
);

-- ============================ RLS ============================
-- Ứng dụng set `app.tenant_id` theo JWT. Chủ bảng không bị RLS chặn để migration chạy được;
-- production nên dùng user DB riêng (không phải owner) cho ứng dụng.

ALTER TABLE price_lists ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON price_lists
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE price_list_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON price_list_items
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE takeoffs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON takeoffs
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE takeoff_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON takeoff_items
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON quotations
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE quotation_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON quotation_items
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON audit_logs
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
