-- Bina Netplan | Studio — Skema PostgreSQL (jalankan di database: bina_netplan)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabel Denah Bangunan (Floor Plans)
CREATE TABLE IF NOT EXISTS floor_plans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(50) NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    location_label  VARCHAR(150),
    grid_size       INTEGER NOT NULL DEFAULT 24,
    canvas_width    INTEGER NOT NULL DEFAULT 1600,
    canvas_height   INTEGER NOT NULL DEFAULT 1000,
    plan_data       JSONB NOT NULL DEFAULT '{"rooms":[],"walls":[],"doors":[],"labels":[]}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_floor_plans_plan_data_gin ON floor_plans USING GIN (plan_data);

-- 2. Tabel Peta Jaringan (Network Maps)
CREATE TABLE IF NOT EXISTS network_maps (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    floor_plan_id   UUID REFERENCES floor_plans(id) ON DELETE SET NULL,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    default_view    VARCHAR(20) NOT NULL DEFAULT 'with_plan',
    imported_plan   JSONB,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_network_maps_floor_plan_id ON network_maps(floor_plan_id);

-- 3. Tabel Perangkat Jaringan (ISP, MikroTik, Router, Switch, Extender, AP, Client)
CREATE TABLE IF NOT EXISTS network_devices (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    map_id          UUID NOT NULL REFERENCES network_maps(id) ON DELETE CASCADE,
    device_type     VARCHAR(30) NOT NULL,
    label           VARCHAR(120) NOT NULL,
    room_id         VARCHAR(100),
    room_name       VARCHAR(120),
    pos_x           DOUBLE PRECISION NOT NULL DEFAULT 0,
    pos_y           DOUBLE PRECISION NOT NULL DEFAULT 0,
    ip_address      INET,
    ssid_or_vlan    VARCHAR(100),
    notes           TEXT,
    metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_network_devices_map_id ON network_devices(map_id);

-- 4. Tabel Garis Koneksi Antar Perangkat (Lines / Links)
CREATE TABLE IF NOT EXISTS network_links (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    map_id          UUID NOT NULL REFERENCES network_maps(id) ON DELETE CASCADE,
    source_node_id  UUID NOT NULL REFERENCES network_devices(id) ON DELETE CASCADE,
    target_node_id  UUID NOT NULL REFERENCES network_devices(id) ON DELETE CASCADE,
    link_type       VARCHAR(20) NOT NULL DEFAULT 'lan',
    routing_style   VARCHAR(20) NOT NULL DEFAULT 'orthogonal',
    port_info       VARCHAR(100),
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_no_self_link CHECK (source_node_id <> target_node_id)
);

CREATE INDEX IF NOT EXISTS idx_network_links_map_id ON network_links(map_id);
