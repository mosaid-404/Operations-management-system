
-- جداول نظام إدارة التشغيل

-- 1. جدول الإعدادات
CREATE TABLE IF NOT EXISTS settings (
    id TEXT PRIMARY KEY,
    admin_username TEXT NOT NULL DEFAULT 'admin',
    admin_password TEXT NOT NULL DEFAULT 'admin',
    dark_mode BOOLEAN DEFAULT false,
    company_name TEXT DEFAULT 'نظام إدارة التشغيل',
    logo_url TEXT
);

-- 2. جدول السائقين
CREATE TABLE IF NOT EXISTS drivers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    line TEXT,
    factory TEXT,
    shifts JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. جدول السجلات (الورديات اليومية)
CREATE TABLE IF NOT EXISTS shift_records (
    id BIGSERIAL PRIMARY KEY,
    driver_id TEXT REFERENCES drivers(id) ON DELETE CASCADE,
    date TEXT NOT NULL, -- YYYY-MM-DD
    shift_id TEXT NOT NULL,
    morning BOOLEAN DEFAULT false,
    evening BOOLEAN DEFAULT false,
    UNIQUE(driver_id, date, shift_id)
);

-- 4. جدول الخصومات
CREATE TABLE IF NOT EXISTS deductions (
    id TEXT PRIMARY KEY,
    driver_id TEXT REFERENCES drivers(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL, -- YYYY-MM
    amount NUMERIC NOT NULL DEFAULT 0,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. جدول الشغل الإضافي
CREATE TABLE IF NOT EXISTS extra_works (
    id TEXT PRIMARY KEY,
    driver_id TEXT REFERENCES drivers(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL, -- YYYY-MM
    amount NUMERIC NOT NULL DEFAULT 0,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. جدول الملاحظات
CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    driver_id TEXT REFERENCES drivers(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL, -- YYYY-MM
    items JSONB DEFAULT '[]'::jsonb,
    UNIQUE(driver_id, month_year)
);

-- إدراج إعدادات افتراضية إذا لم توجد
INSERT INTO settings (id, admin_username, admin_password, company_name)
VALUES ('main', 'admin', 'admin', 'نظام إدارة التشغيل')
ON CONFLICT (id) DO NOTHING;
