CREATE TABLE cutting_runs (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id      uuid         NOT NULL REFERENCES tenants (id),
    owner_username varchar(100) NOT NULL,
    request_payload jsonb       NOT NULL,
    result_payload  jsonb       NOT NULL,
    created_at     timestamptz  NOT NULL DEFAULT now(),
    updated_at     timestamptz,
    created_by     varchar(100),
    updated_by     varchar(100),
    version        bigint       NOT NULL DEFAULT 0
);
CREATE INDEX idx_cutting_runs_owner_time
    ON cutting_runs (tenant_id, owner_username, created_at DESC);

CREATE TABLE aluminum_remnants (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id      uuid         NOT NULL REFERENCES tenants (id),
    owner_username varchar(100) NOT NULL,
    variant_code   varchar(100) NOT NULL,
    profile_code   varchar(100) NOT NULL,
    length_mm      int          NOT NULL CHECK (length_mm > 10),
    source_run_id  uuid REFERENCES cutting_runs (id) ON DELETE SET NULL,
    created_at     timestamptz  NOT NULL DEFAULT now(),
    updated_at     timestamptz,
    created_by     varchar(100),
    updated_by     varchar(100),
    version        bigint       NOT NULL DEFAULT 0
);
CREATE INDEX idx_aluminum_remnants_owner_profile
    ON aluminum_remnants (tenant_id, owner_username, variant_code, profile_code, length_mm);

ALTER TABLE cutting_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON cutting_runs
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE aluminum_remnants ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON aluminum_remnants
    USING (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid);
