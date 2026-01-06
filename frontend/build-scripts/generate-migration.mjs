import { readFileSync, writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read the JSON data
const seedStockData = JSON.parse(
  readFileSync(join(__dirname, "..", "seed-data", "seedstock.json"), "utf-8")
);

console.log(`Loaded ${seedStockData.length} seed stock entries`);

// Generate SQL INSERT statements
const generateInsertStatements = () => {
  const statements = [];

  seedStockData.forEach(plant => {
    const { category, name, variety, source, sowBy, sowPeriod, image, notes } =
      plant;

    // Extract source URL if it's an object
    let sourceText = null;
    let sourceUrl = null;

    if (source && typeof source === "object") {
      sourceText = source.text;
      sourceUrl = source.url;
    } else if (source) {
      sourceText = source;
    }

    // Escape single quotes for SQL
    const escape = str => {
      if (str === null || str === undefined) return "NULL";
      return `'${String(str).replace(/'/g, "''")}'`;
    };

    // Use the image filename directly (already clean now)
    const imageKey = image ? `images/${image}` : null;

    const sql = `INSERT INTO seed_stock (category, name, variety, source, source_url, sow_by, sow_start, sow_end, image_key, notes) VALUES (
  ${escape(category)},
  ${escape(name)},
  ${escape(variety)},
  ${escape(sourceText)},
  ${escape(sourceUrl)},
  ${escape(sowBy)},
  ${escape(sowPeriod?.start)},
  ${escape(sowPeriod?.end)},
  ${escape(imageKey)},
  ${escape(notes)}
);`;

    statements.push(sql);
  });

  return statements.join("\n\n");
};

// Generate the migration file
const migrationSQL = `-- Migration: Import Seed Stock Data
-- Generated: ${new Date().toISOString()}
-- Source: seedstock.json (${seedStockData.length} entries)

${generateInsertStatements()}
`;

// Save to file
const outputPath = join(
  __dirname,
  "..",
  "worker",
  "migrate-seedstock-data.sql"
);
writeFileSync(outputPath, migrationSQL);

console.log(`\n✓ Migration file created: ${outputPath}`);
console.log(`\nTo apply this migration:`);
console.log(`1. Create the database: wrangler d1 create plantpal-seedstock`);
console.log(
  `2. Apply schema: wrangler d1 execute plantpal-seedstock --file=worker/schema-seedstock.sql`
);
console.log(
  `3. Import data: wrangler d1 execute plantpal-seedstock --file=worker/migrate-seedstock-data.sql`
);
console.log(`\nOr run locally:`);
console.log(
  `wrangler d1 execute plantpal-seedstock --local --file=worker/schema-seedstock.sql`
);
console.log(
  `wrangler d1 execute plantpal-seedstock --local --file=worker/migrate-seedstock-data.sql`
);
