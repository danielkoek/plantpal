// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AuthManager } from "../authManager.mjs";

/**
 * Seed Stock API for Cloudflare Workers
 * Manages seed stock data using D1 database and R2 for images
 */

export class SeedStockApi {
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
   * @returns {Promise<{data: Array, total: number, limit: number, offset: number}>}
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

  /**
   * GET /api/seedstock - List all seed stock with optional filters
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static GetAllSeedStock(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock",
        request: {
          query: z.object({
            category: z.string().optional(),
            search: z.string().optional(),
            limit: z.string().optional(),
            offset: z.string().optional(),
            sortBy: z.string().optional(),
            sortOrder: z.string().optional(),
          }),
        },
        responses: {
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  data: z.array(z.any()),
                  total: z.number(),
                  limit: z.number(),
                  offset: z.number(),
                }),
              },
            },
            description: "Retrieve all seed stock with optional filters",
          },
        },
      }),
      async c => {
        try {
          const api = new SeedStockApi(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const options = {
            category: c.req.query("category"),
            search: c.req.query("search"),
            limit: parseInt(c.req.query("limit") || "50"),
            offset: parseInt(c.req.query("offset") || "0"),
            sortBy: c.req.query("sortBy") || "name",
            sortOrder: c.req.query("sortOrder") || "ASC",
          };
          const result = await api.getAll(options);
          return c.json({ success: true, ...result }, 200);
        } catch (error) {
          console.error("Error fetching seed stock:", error);
          return c.json({ success: false, error: error.message }, 500);
        }
      }
    );
    return apiManager;
  }

  /**
   * GET /api/seedstock/:id - Get single seed stock entry
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static GetSeedStockById(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock/{id}",
        request: {
          params: z.object({
            id: z.string().openapi({
              param: {
                name: "id",
                in: "path",
              },
              example: "1",
            }),
          }),
        },
        responses: {
          404: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  error: z.string(),
                }),
              },
            },
            description: "Seed stock not found",
          },
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  data: z.any(),
                }),
              },
            },
            description: "Retrieve a single seed stock entry",
          },
        },
      }),
      async c => {
        try {
          const id = parseInt(c.req.param("id"));
          const api = new SeedStockApi(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const seedStock = await api.getById(id);

          if (!seedStock) {
            return c.json(
              { success: false, error: "Seed stock not found :" + id },
              404
            );
          }

          return c.json({ success: true, data: seedStock }, 200);
        } catch (error) {
          console.error("Error fetching seed stock:", error);
          return c.json({ success: false, error: error.message }, 500);
        }
      }
    );
    return apiManager;
  }

  /**
   * GET /api/seedstock/categories - Get all categories
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static GetCategories(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock/categories",
        request: {},
        responses: {
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  categories: z.array(
                    z.object({
                      category: z.string(),
                      count: z.number(),
                    })
                  ),
                }),
              },
            },
            description: "Get all categories with counts",
          },
        },
      }),
      async c => {
        try {
          const api = new SeedStockApi(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const categories = await api.getCategories();
          return c.json({ success: true, categories }, 200);
        } catch (error) {
          console.error("Error fetching categories:", error);
          return c.json({ success: false, error: error.message }, 500);
        }
      }
    );
    return apiManager;
  }

  /**
   * GET /api/seedstock/search - Search seed stock
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static SearchSeedStock(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock/search",
        request: {
          query: z.object({
            q: z.string(),
            limit: z.string().optional(),
          }),
        },
        responses: {
          400: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  error: z.string(),
                }),
              },
            },
            description: "Bad request",
          },
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  results: z.array(z.any()),
                  count: z.number(),
                }),
              },
            },
            description: "Search results",
          },
        },
      }),
      async c => {
        try {
          const query = c.req.query("q");
          const limit = parseInt(c.req.query("limit") || "20");

          if (!query) {
            return c.json(
              { success: false, error: "Search query is required" },
              400
            );
          }

          const api = new SeedStockApi(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const results = await api.search(query, limit);
          return c.json({ success: true, results, count: results.length }, 200);
        } catch (error) {
          console.error("Error searching seed stock:", error);
          return c.json({ success: false, error: error.message }, 500);
        }
      }
    );
    return apiManager;
  }

  /**
   * GET /api/seedstock/sowing-now - Get plants to sow this month
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static GetSowingNow(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock/sowing-now",
        request: {
          query: z.object({
            month: z.string().optional(),
          }),
        },
        responses: {
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  results: z.array(z.any()),
                  count: z.number(),
                }),
              },
            },
            description: "Get plants to sow this month",
          },
        },
      }),
      async c => {
        try {
          const month = c.req.query("month");
          const api = new SeedStockApi(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const results = await api.getSowingNow(month);
          return c.json({ success: true, results, count: results.length }, 200);
        } catch (error) {
          console.error("Error fetching sowing schedule:", error);
          return c.json({ success: false, error: error.message }, 500);
        }
      }
    );
    return apiManager;
  }

  /**
   * GET /api/seedstock/export - Export all data as JSON
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static ExportSeedStock(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock/export",
        request: {},
        responses: {
          200: {
            content: {
              "application/json": {
                schema: z.array(z.any()),
              },
            },
            description: "Export all seed stock data",
          },
        },
      }),
      async c => {
        try {
          const api = new SeedStockApi(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const data = await api.exportAll();
          c.header("Content-Type", "application/json");
          c.header(
            "Content-Disposition",
            `attachment; filename="seedstock-export-${new Date().toISOString().split("T")[0]}.json"`
          );
          return c.json(data, 200);
        } catch (error) {
          console.error("Error exporting seed stock:", error);
          return c.json({ success: false, error: error.message }, 500);
        }
      }
    );
    return apiManager;
  }

  /**
   * POST /api/seedstock - Create new seed stock entry
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @param {z.ZodSchema} UnauthorizedInfo
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static CreateSeedStock(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "post",
        path: "api/seedstock",
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        request: {
          body: {
            content: {
              "application/json": {
                schema: z.object({
                  category: z.string(),
                  name: z.string(),
                  variety: z.string().nullable().optional(),
                  source: z.string().nullable().optional(),
                  source_url: z.string().nullable().optional(),
                  sow_by: z.string().nullable().optional(),
                  sow_start: z.string().nullable().optional(),
                  sow_end: z.string().nullable().optional(),
                  image_key: z.string().nullable().optional(),
                  notes: z.string().nullable().optional(),
                }),
              },
            },
          },
        },
        responses: {
          401: {
            content: {
              "application/json": {
                schema: UnauthorizedInfo,
              },
            },
            description: "Unauthorized to perform this action",
          },
          400: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  error: z.string(),
                }),
              },
            },
            description: "Bad request",
          },
          201: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  id: z.number(),
                }),
              },
            },
            description: "Seed stock created successfully",
          },
        },
      }),
      async c => {
        try {
          let auth = c.req.header("Authorization");
          if (auth != null) {
            const authJwt = AuthManager.decodeJWT(auth);
            if (authJwt.username === "dkoek") {
              const data = c.req.valid("json");
              const api = new SeedStockApi(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await api.create(data);
              return c.json({ success: true, id: result.id }, 201);
            }
          }
          return c.json({ Reason: "No Authorization header found" }, 401);
        } catch (error) {
          console.error("Error creating seed stock:", error);
          return c.json({ success: false, error: error.message }, 400);
        }
      }
    );
    return apiManager;
  }

  /**
   * PUT /api/seedstock/:id - Update seed stock entry
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @param {z.ZodSchema} UnauthorizedInfo
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static UpdateSeedStock(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "put",
        path: "api/seedstock/{id}",
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        request: {
          params: z.object({
            id: z.string().openapi({
              param: {
                name: "id",
                in: "path",
              },
              example: "1",
            }),
          }),
          body: {
            content: {
              "application/json": {
                schema: z.object({
                  category: z.string().optional(),
                  name: z.string().optional(),
                  variety: z.string().nullable().optional(),
                  source: z.string().nullable().optional(),
                  source_url: z.string().nullable().optional(),
                  sow_by: z.string().nullable().optional(),
                  sow_start: z.string().nullable().optional(),
                  sow_end: z.string().nullable().optional(),
                  image_key: z.string().nullable().optional(),
                  notes: z.string().nullable().optional(),
                }),
              },
            },
          },
        },
        responses: {
          401: {
            content: {
              "application/json": {
                schema: UnauthorizedInfo,
              },
            },
            description: "Unauthorized to perform this action",
          },
          400: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  error: z.string(),
                }),
              },
            },
            description: "Bad request",
          },
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  changes: z.number(),
                }),
              },
            },
            description: "Seed stock updated successfully",
          },
        },
      }),
      async c => {
        try {
          let auth = c.req.header("Authorization");
          if (auth != null) {
            const authJwt = AuthManager.decodeJWT(auth);
            if (authJwt.username === "dkoek") {
              const id = parseInt(c.req.param("id"));
              const data = c.req.valid("json");
              const api = new SeedStockApi(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await api.update(id, data);
              return c.json({ success: true, changes: result.changes }, 200);
            }
          }
          return c.json({ Reason: "No Authorization header found" }, 401);
        } catch (error) {
          console.error("Error updating seed stock:", error);
          return c.json({ success: false, error: error.message }, 400);
        }
      }
    );
    return apiManager;
  }

  /**
   * DELETE /api/seedstock/:id - Delete seed stock entry
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @param {z.ZodSchema} UnauthorizedInfo
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static DeleteSeedStock(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "delete",
        path: "api/seedstock/{id}",
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        request: {
          params: z.object({
            id: z.string().openapi({
              param: {
                name: "id",
                in: "path",
              },
              example: "1",
            }),
          }),
        },
        responses: {
          401: {
            content: {
              "application/json": {
                schema: UnauthorizedInfo,
              },
            },
            description: "Unauthorized to perform this action",
          },
          400: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  error: z.string(),
                }),
              },
            },
            description: "Bad request",
          },
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  changes: z.number(),
                }),
              },
            },
            description: "Seed stock deleted successfully",
          },
        },
      }),
      async c => {
        try {
          let auth = c.req.header("Authorization");
          if (auth != null) {
            const authJwt = AuthManager.decodeJWT(auth);
            if (authJwt.username === "dkoek") {
              const id = parseInt(c.req.param("id"));
              const api = new SeedStockApi(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2,
                c.env.SEEDSTOCK_R2
              );
              const result = await api.delete(id);
              return c.json({ success: true, changes: result.changes }, 200);
            }
          }
          return c.json({ Reason: "No Authorization header found" }, 401);
        } catch (error) {
          console.error("Error deleting seed stock:", error);
          return c.json({ success: false, error: error.message }, 400);
        }
      }
    );
    return apiManager;
  }

  /**
   * POST /api/seedstock/import - Import seed stock from JSON
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @param {z.ZodSchema} UnauthorizedInfo
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static ImportSeedStock(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "post",
        path: "api/seedstock/import",
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        request: {
          body: {
            content: {
              "application/json": {
                schema: z.array(z.any()),
              },
            },
          },
        },
        responses: {
          401: {
            content: {
              "application/json": {
                schema: UnauthorizedInfo,
              },
            },
            description: "Unauthorized to perform this action",
          },
          400: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  error: z.string(),
                }),
              },
            },
            description: "Bad request",
          },
          200: {
            content: {
              "application/json": {
                schema: z.object({
                  success: z.boolean(),
                  imported: z.number(),
                  errors: z.array(z.any()),
                }),
              },
            },
            description: "Import completed",
          },
        },
      }),
      async c => {
        try {
          let auth = c.req.header("Authorization");
          if (auth != null) {
            const authJwt = AuthManager.decodeJWT(auth);
            if (authJwt.username === "dkoek") {
              const data = c.req.valid("json");
              if (!Array.isArray(data)) {
                return c.json(
                  {
                    success: false,
                    error: "Expected an array of seed stock entries",
                  },
                  400
                );
              }
              const api = new SeedStockApi(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await api.importFromJson(data);
              return c.json(
                {
                  success: true,
                  imported: result.imported,
                  errors: result.errors,
                },
                200
              );
            }
          }
          return c.json({ Reason: "No Authorization header found" }, 401);
        } catch (error) {
          console.error("Error importing seed stock:", error);
          return c.json({ success: false, error: error.message }, 400);
        }
      }
    );
    return apiManager;
  }
}
