/**
 * TypeScript definitions for Seed Stock system
 */

/**
 * Main seed stock entry
 */
interface SeedStock {
  id: number;
  category: string | null;
  name: string;
  variety: string | null;
  source: string | null;
  source_url: string | null;
  sow_by: string | null;
  sow_start: string | null;
  sow_end: string | null;
  image_key: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Seed stock creation data (for POST)
 */
interface SeedStockCreate {
  category: string;
  name: string;
  variety?: string | null;
  source?: string | null;
  source_url?: string | null;
  sow_by?: string | null;
  sow_start?: string | null;
  sow_end?: string | null;
  image_key?: string | null;
  notes?: string | null;
}

/**
 * Seed stock update data (for PUT)
 */
interface SeedStockUpdate {
  category?: string;
  name?: string;
  variety?: string | null;
  source?: string | null;
  source_url?: string | null;
  sow_by?: string | null;
  sow_start?: string | null;
  sow_end?: string | null;
  image_key?: string | null;
  notes?: string | null;
}

/**
 * API list response
 */
interface SeedStockListResponse {
  success: boolean;
  data: SeedStock[];
  total: number;
  limit: number;
  offset: number;
}

/**
 * API single item response
 */
interface SeedStockResponse {
  success: boolean;
  data?: SeedStock;
  error?: string;
}

/**
 * API create response
 */
interface SeedStockCreateResponse {
  success: boolean;
  id?: number;
  error?: string;
}

/**
 * API update/delete response
 */
interface SeedStockModifyResponse {
  success: boolean;
  changes?: number;
  error?: string;
}

/**
 * Category with count
 */
interface SeedStockCategory {
  category: string;
  count: number;
}

/**
 * Categories response
 */
interface SeedStockCategoriesResponse {
  success: boolean;
  categories: SeedStockCategory[];
  error?: string;
}

/**
 * Search response
 */
interface SeedStockSearchResponse {
  success: boolean;
  results: SeedStock[];
  count: number;
  error?: string;
}

/**
 * Image upload response
 */
interface SeedStockImageUploadResponse {
  success: boolean;
  imageKey?: string;
  error?: string;
}

/**
 * Import response
 */
interface SeedStockImportResponse {
  success: boolean;
  imported: number;
  errors: Array<{
    item: any;
    error: string;
  }>;
}

/**
 * Query parameters for listing seed stock
 */
interface SeedStockQueryParams {
  category?: string;
  search?: string;
  limit?: number;
  offset?: number;
  sortBy?: "id" | "name" | "category" | "variety" | "created_at" | "updated_at";
  sortOrder?: "ASC" | "DESC";
}

/**
 * Environment bindings for Cloudflare Workers
 */
interface Env {
  // Existing bindings
  PLANT_TAGS: KVNamespace;
  PLANT_INFO: KVNamespace;
  USERS: KVNamespace;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  JWT_TOKEN_KEY: string;

  // Seed stock bindings
  SEEDSTOCK_DB: D1Database;
  SEEDSTOCK_R2: R2Bucket;
}
