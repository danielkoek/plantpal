import { SeedStock } from "./SeedStock.mjs";

/**
 * Seed Stock Repository
 * Handles all database operations for seed stock data
 * Uses Cloudflare D1 database and R2 for images
 */
export class SeedStockRepository {
  /**
   * @param {D1Database} db - Cloudflare D1 database
   * @param {R2Bucket} [r2] - Cloudflare R2 bucket for images (optional)
   */
  constructor(db, r2) {
    this.db = db;
    this.r2 = r2;
  }

  /**
   * Get all seed stock with optional filtering and pagination
   * @param {Object} options - Query options
   * @param {string} [options.category] - Filter by category
   * @param {string} [options.search] - Search in name, variety, notes
   * @param {number} [options.limit=50] - Results per page
   * @param {number} [options.offset=0] - Pagination offset
   * @param {string} [options.sortBy='name'] - Sort field
   * @param {string} [options.sortOrder='ASC'] - Sort direction
   * @returns {Promise<{data: Array<SeedStock>, total: number, limit: number, offset: number}>}
   */
  async getAll(options = {}) {
    const {
      category = null,
      search = null,
      limit = 50,
      offset = 0,
      sortBy = "name",
      sortOrder = "ASC",
    } = options;

    let query = "SELECT * FROM seed_stock WHERE 1=1";
    const params = [];

    if (category) {
      query += " AND category = ?";
      params.push(category);
    }

    if (search) {
      query += " AND (name LIKE ? OR variety LIKE ? OR notes LIKE ?)";
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    // Get total count
    const countQuery = query.replace("SELECT *", "SELECT COUNT(*) as count");
    const countResult = await this.db
      .prepare(countQuery)
      .bind(...params)
      .first();
    const total = countResult?.count || 0;

    // Add sorting and pagination
    const allowedSortFields = [
      "id",
      "name",
      "category",
      "variety",
      "created_at",
      "updated_at",
    ];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : "name";
    const order = sortOrder.toUpperCase() === "DESC" ? "DESC" : "ASC";

    query += ` ORDER BY ${sortField} ${order} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const result = await this.db
      .prepare(query)
      .bind(...params)
      .all();

    return {
      data: result.results || [],
      total,
      limit,
      offset,
    };
  }

  /**
   * Get single seed stock entry by ID
   * @param {number} id - Seed stock ID
   * @returns {Promise<Object|null>}
   */
  async getById(id) {
    const result = await this.db
      .prepare("SELECT * FROM seed_stock WHERE id = ?")
      .bind(id)
      .first();

    return result || null;
  }

  /**
   * Create new seed stock entry
   * @param {Object} data - Seed stock data
   * @returns {Promise<{id: number, success: boolean}>}
   */
  async create(data) {
    const {
      category,
      name,
      variety = null,
      source = null,
      source_url = null,
      sow_by = null,
      sow_start = null,
      sow_end = null,
      image_key = null,
      notes = null,
    } = data;

    if (!category || !name) {
      throw new Error("Category and name are required");
    }

    const result = await this.db
      .prepare(
        `INSERT INTO seed_stock 
        (category, name, variety, source, source_url, sow_by, sow_start, sow_end, image_key, notes) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        category,
        name,
        variety,
        source,
        source_url,
        sow_by,
        sow_start,
        sow_end,
        image_key,
        notes
      )
      .run();

    return {
      id: result.meta.last_row_id,
      success: result.success,
    };
  }

  /**
   * Update existing seed stock entry
   * @param {number} id - Seed stock ID
   * @param {Object} data - Updated data
   * @returns {Promise<{success: boolean, changes: number}>}
   */
  async update(id, data) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error(`Seed stock with id ${id} not found`);
    }

    const updates = [];
    const params = [];

    const allowedFields = [
      "category",
      "name",
      "variety",
      "source",
      "source_url",
      "sow_by",
      "sow_start",
      "sow_end",
      "image_key",
      "notes",
    ];

    allowedFields.forEach(field => {
      if (data.hasOwnProperty(field)) {
        updates.push(`${field} = ?`);
        params.push(data[field]);
      }
    });

    if (updates.length === 0) {
      throw new Error("No valid fields to update");
    }

    params.push(id);

    const result = await this.db
      .prepare(`UPDATE seed_stock SET ${updates.join(", ")} WHERE id = ?`)
      .bind(...params)
      .run();

    return {
      success: result.success,
      changes: result.meta.changes,
    };
  }

  /**
   * Delete seed stock entry
   * @param {number} id - Seed stock ID
   * @returns {Promise<{success: boolean, changes: number}>}
   */
  async delete(id) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error(`Seed stock with id ${id} not found`);
    }

    // If R2 is configured, delete the image
    if (this.r2 && existing.image_key) {
      try {
        await this.r2.delete(existing.image_key);
      } catch (error) {
        console.error("Failed to delete image from R2:", error);
      }
    }

    const result = await this.db
      .prepare("DELETE FROM seed_stock WHERE id = ?")
      .bind(id)
      .run();

    return {
      success: result.success,
      changes: result.meta.changes,
    };
  }

  /**
   * Get all unique categories
   * @returns {Promise<Array<{category: string, count: number}>>}
   */
  async getCategories() {
    const result = await this.db
      .prepare(
        `SELECT category, COUNT(*) as count 
         FROM seed_stock 
         WHERE category IS NOT NULL 
         GROUP BY category 
         ORDER BY category`
      )
      .all();

    return result.results || [];
  }

  /**
   * Search using full-text search
   * @param {string} query - Search query
   * @param {number} [limit=20] - Max results
   * @returns {Promise<Array>}
   */
  async search(query, limit = 20) {
    if (!query || query.trim().length === 0) {
      return [];
    }

    try {
      const result = await this.db
        .prepare(
          `SELECT s.* FROM seed_stock s
           JOIN seed_stock_fts fts ON s.id = fts.rowid
           WHERE seed_stock_fts MATCH ?
           ORDER BY rank
           LIMIT ?`
        )
        .bind(query, limit)
        .all();

      return result.results || [];
    } catch (error) {
      // Fallback to LIKE search if FTS fails
      return this.getAll({ search: query, limit });
    }
  }

  /**
   * Get seed stock filtered by sowing period (current month)
   * @param {string} [month] - Month name (e.g., 'Jan', 'April')
   * @returns {Promise<Array>}
   */
  async getSowingNow(month = null) {
    if (!month) {
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      month = monthNames[new Date().getMonth()];
    }

    const result = await this.db
      .prepare(
        `SELECT * FROM seed_stock 
         WHERE sow_start LIKE ? OR sow_end LIKE ?
         ORDER BY name`
      )
      .bind(`%${month}%`, `%${month}%`)
      .all();

    return result.results || [];
  }

  /**
   * Upload image to R2 bucket
   * @param {number} id - Seed stock ID
   * @param {ArrayBuffer} imageData - Image file data
   * @param {string} contentType - MIME type
   * @returns {Promise<{success: boolean, imageKey: string}>}
   */
  async uploadImage(id, imageData, contentType) {
    if (!this.r2) {
      throw new Error("R2 bucket not configured");
    }

    const seedStock = await this.getById(id);
    if (!seedStock) {
      throw new Error(`Seed stock with id ${id} not found`);
    }

    // Generate image key
    const ext = contentType.split("/")[1] || "jpg";
    const imageKey =
      `images/${seedStock.category}-${seedStock.name}-${seedStock.variety || "default"}`
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") + `.${ext}`;

    // Upload to R2
    await this.r2.put(imageKey, imageData, {
      httpMetadata: {
        contentType,
      },
    });

    // Update database with image key
    await this.update(id, { image_key: imageKey });

    return {
      success: true,
      imageKey,
    };
  }

  /**
   * Get image URL from R2
   * @param {string} imageKey - Image key in R2
   * @returns {Promise<string|null>}
   */
  async getImageUrl(imageKey) {
    if (!this.r2 || !imageKey) {
      return null;
    }

    const object = await this.r2.get(imageKey);
    if (!object) {
      return null;
    }

    // Return public URL if custom domain is configured
    // Otherwise, return signed URL or data URL
    return imageKey;
  }

  /**
   * Get image from R2 by seed stock ID
   * @param {number} id - Seed stock ID
   * @returns {Promise<{data: ArrayBuffer, contentType: string}|null>}
   */
  async getImage(id) {
    if (!this.r2) {
      throw new Error("R2 bucket not configured");
    }

    const seedStock = await this.getById(id);
    if (!seedStock || !seedStock.image_key) {
      return null;
    }

    const object = await this.r2.get(seedStock.image_key);
    if (!object) {
      return null;
    }

    return {
      data: await object.arrayBuffer(),
      contentType: object.httpMetadata?.contentType || "image/jpeg",
    };
  }

  /**
   * Export all seed stock as JSON
   * @returns {Promise<Array>}
   */
  async exportAll() {
    const result = await this.db
      .prepare("SELECT * FROM seed_stock ORDER BY category, name")
      .all();

    return result.results || [];
  }

  /**
   * Import seed stock from JSON
   * @param {Array} data - Array of seed stock objects
   * @returns {Promise<{imported: number, errors: Array}>}
   */
  async importFromJson(data) {
    let imported = 0;
    const errors = [];

    for (const item of data) {
      try {
        await this.create(item);
        imported++;
      } catch (error) {
        errors.push({
          item,
          error: error.message,
        });
      }
    }

    return { imported, errors };
  }
}
