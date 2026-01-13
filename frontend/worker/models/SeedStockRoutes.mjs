// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AuthManager } from "../authManager.mjs";
import { SeedStockRepository } from "./SeedStockRepository.mjs";

/**
 * Seed Stock API Routes
 * HTTP route handlers for the Seed Stock API
 */
export class SeedStockRoutes {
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
          const repository = new SeedStockRepository(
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
          const result = await repository.getAll(options);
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
          const repository = new SeedStockRepository(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const seedStock = await repository.getById(id);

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
   * GET /api/seedstock/:id/image - Get image for seed stock entry
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>}
   */
  static GetSeedStockImage(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/seedstock/{id}/image",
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
            description: "Image not found",
          },
          200: {
            content: {
              "image/jpeg": {
                schema: z.any(),
              },
              "image/png": {
                schema: z.any(),
              },
              "image/webp": {
                schema: z.any(),
              },
            },
            description: "Retrieve seed stock image",
          },
        },
      }),
      async c => {
        try {
          const id = parseInt(c.req.param("id"));
          const repository = new SeedStockRepository(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const imageData = await repository.getImage(id);

          if (!imageData) {
            return c.json(
              {
                success: false,
                error: "Image not found for seed stock ID: " + id,
              },
              404
            );
          }

          c.header("Content-Type", imageData.contentType);
          c.header("Cache-Control", "public, max-age=86400");
          return c.body(imageData.data);
        } catch (error) {
          console.error("Error fetching seed stock image:", error);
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
          const repository = new SeedStockRepository(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const categories = await repository.getCategories();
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

          const repository = new SeedStockRepository(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const results = await repository.search(query, limit);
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
          const repository = new SeedStockRepository(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const results = await repository.getSowingNow(month);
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
          const repository = new SeedStockRepository(
            c.env.plantpal_seedstock_db,
            c.env.plantpal_seedstock_r2
          );
          const data = await repository.exportAll();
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
              const repository = new SeedStockRepository(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await repository.create(data);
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
              const repository = new SeedStockRepository(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await repository.update(id, data);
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
              const repository = new SeedStockRepository(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await repository.delete(id);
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
              const repository = new SeedStockRepository(
                c.env.plantpal_seedstock_db,
                c.env.plantpal_seedstock_r2
              );
              const result = await repository.importFromJson(data);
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
