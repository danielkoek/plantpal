-- Seed Stock Database Schema for Cloudflare D1
-- Run this to initialize the database

-- Main seed stock table
CREATE TABLE IF NOT EXISTS seed_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  variety TEXT,
  source TEXT,
  source_url TEXT,
  sow_by TEXT,
  sow_start TEXT,
  sow_end TEXT,
  image_key TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_category ON seed_stock(category);
CREATE INDEX IF NOT EXISTS idx_name ON seed_stock(name);
CREATE INDEX IF NOT EXISTS idx_variety ON seed_stock(variety);
CREATE INDEX IF NOT EXISTS idx_sow_dates ON seed_stock(sow_start, sow_end);
CREATE INDEX IF NOT EXISTS idx_created_at ON seed_stock(created_at DESC);

-- Trigger to update updated_at timestamp
CREATE TRIGGER IF NOT EXISTS update_seed_stock_timestamp 
AFTER UPDATE ON seed_stock
BEGIN
  UPDATE seed_stock SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Optional: Categories table for normalization
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default categories from your data
INSERT OR IGNORE INTO categories (name) VALUES
  ('Herbs'),
  ('Squash'),
  ('Flowers'),
  ('Fruit'),
  ('Peas'),
  ('Tomatoes'),
  ('Brassica'),
  ('Onions'),
  ('Carrots'),
  ('Cucumbers'),
  ('Lettuce'),
  ('Greens'),
  ('Peppers');

-- Optional: Sources table for tracking seed suppliers
CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  website TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Full-text search virtual table (for advanced searching)
CREATE VIRTUAL TABLE IF NOT EXISTS seed_stock_fts USING fts5(
  name,
  variety,
  category,
  notes,
  content=seed_stock,
  content_rowid=id
);

-- Triggers to keep FTS table in sync
CREATE TRIGGER IF NOT EXISTS seed_stock_fts_insert AFTER INSERT ON seed_stock BEGIN
  INSERT INTO seed_stock_fts(rowid, name, variety, category, notes)
  VALUES (new.id, new.name, new.variety, new.category, new.notes);
END;

CREATE TRIGGER IF NOT EXISTS seed_stock_fts_delete AFTER DELETE ON seed_stock BEGIN
  DELETE FROM seed_stock_fts WHERE rowid = old.id;
END;

CREATE TRIGGER IF NOT EXISTS seed_stock_fts_update AFTER UPDATE ON seed_stock BEGIN
  DELETE FROM seed_stock_fts WHERE rowid = old.id;
  INSERT INTO seed_stock_fts(rowid, name, variety, category, notes)
  VALUES (new.id, new.name, new.variety, new.category, new.notes);
END;
