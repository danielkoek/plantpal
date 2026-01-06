/**
 * Seed Stock API Routes for Hono
 * Handles all seed stock CRUD operations
 */

import { Hono } from "hono";
import { SeedStockApi } from "./models/SeedStock.mjs";

const seedStockRoutes = new Hono();

/**
 * GET /api/seedstock - List all seed stock with optional filters
 * Query params: category, search, limit, offset, sortBy, sortOrder
 */
seedStockRoutes.get("/", async c => {
  try {
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB, c.env.SEEDSTOCK_R2);

    const options = {
      category: c.req.query("category"),
      search: c.req.query("search"),
      limit: parseInt(c.req.query("limit") || "50"),
      offset: parseInt(c.req.query("offset") || "0"),
      sortBy: c.req.query("sortBy") || "name",
      sortOrder: c.req.query("sortOrder") || "ASC",
    };

    const result = await api.getAll(options);

    return c.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Error fetching seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * GET /api/seedstock/categories - Get all categories with counts
 */
seedStockRoutes.get("/categories", async c => {
  try {
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const categories = await api.getCategories();

    return c.json({
      success: true,
      categories,
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * GET /api/seedstock/search - Full-text search
 * Query params: q (search query), limit
 */
seedStockRoutes.get("/search", async c => {
  try {
    const query = c.req.query("q");
    const limit = parseInt(c.req.query("limit") || "20");

    if (!query) {
      return c.json(
        {
          success: false,
          error: "Search query is required",
        },
        400
      );
    }

    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const results = await api.search(query, limit);

    return c.json({
      success: true,
      results,
      count: results.length,
    });
  } catch (error) {
    console.error("Error searching seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * GET /api/seedstock/sowing-now - Get plants to sow this month
 * Query params: month (optional)
 */
seedStockRoutes.get("/sowing-now", async c => {
  try {
    const month = c.req.query("month");
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const results = await api.getSowingNow(month);

    return c.json({
      success: true,
      results,
      count: results.length,
    });
  } catch (error) {
    console.error("Error fetching sowing schedule:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * GET /api/seedstock/export - Export all data as JSON
 */
seedStockRoutes.get("/export", async c => {
  try {
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const data = await api.exportAll();

    // Set headers for file download
    c.header("Content-Type", "application/json");
    c.header(
      "Content-Disposition",
      `attachment; filename="seedstock-export-${new Date().toISOString().split("T")[0]}.json"`
    );

    return c.json(data);
  } catch (error) {
    console.error("Error exporting seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * GET /api/seedstock/:id - Get single seed stock entry
 */
seedStockRoutes.get("/:id", async c => {
  try {
    const id = parseInt(c.req.param("id"));
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const seedStock = await api.getById(id);

    if (!seedStock) {
      return c.json(
        {
          success: false,
          error: "Seed stock not found",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: seedStock,
    });
  } catch (error) {
    console.error("Error fetching seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * POST /api/seedstock - Create new seed stock entry
 * Requires authentication
 */
seedStockRoutes.post("/", async c => {
  try {
    // TODO: Add authentication check
    // const user = await AuthManager.getUserFromContext(c);
    // if (!user) return c.json({ success: false, error: 'Unauthorized' }, 401);

    const data = await c.req.json();
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const result = await api.create(data);

    return c.json(
      {
        success: true,
        id: result.id,
      },
      201
    );
  } catch (error) {
    console.error("Error creating seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

/**
 * PUT /api/seedstock/:id - Update seed stock entry
 * Requires authentication
 */
seedStockRoutes.put("/:id", async c => {
  try {
    // TODO: Add authentication check
    const id = parseInt(c.req.param("id"));
    const data = await c.req.json();
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const result = await api.update(id, data);

    return c.json({
      success: true,
      changes: result.changes,
    });
  } catch (error) {
    console.error("Error updating seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

/**
 * DELETE /api/seedstock/:id - Delete seed stock entry
 * Requires authentication
 */
seedStockRoutes.delete("/:id", async c => {
  try {
    // TODO: Add authentication check
    const id = parseInt(c.req.param("id"));
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB, c.env.SEEDSTOCK_R2);
    const result = await api.delete(id);

    return c.json({
      success: true,
      changes: result.changes,
    });
  } catch (error) {
    console.error("Error deleting seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

/**
 * POST /api/seedstock/:id/image - Upload image for seed stock
 * Requires authentication
 */
seedStockRoutes.post("/:id/image", async c => {
  try {
    // TODO: Add authentication check
    const id = parseInt(c.req.param("id"));

    // Get uploaded file
    const formData = await c.req.formData();
    const file = formData.get("image");

    if (!file || !(file instanceof File)) {
      return c.json(
        {
          success: false,
          error: "No image file provided",
        },
        400
      );
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return c.json(
        {
          success: false,
          error: "Invalid file type. Allowed: JPEG, PNG, WebP",
        },
        400
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return c.json(
        {
          success: false,
          error: "File too large. Maximum size: 5MB",
        },
        400
      );
    }

    const imageData = await file.arrayBuffer();
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB, c.env.SEEDSTOCK_R2);
    const result = await api.uploadImage(id, imageData, file.type);

    return c.json({
      success: true,
      imageKey: result.imageKey,
    });
  } catch (error) {
    console.error("Error uploading image:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

/**
 * GET /api/seedstock/:id/image - Get image for seed stock
 */
seedStockRoutes.get("/:id/image", async c => {
  try {
    const id = parseInt(c.req.param("id"));
    const api = new SeedStockApi(c.env.SEEDSTOCK_DB, c.env.SEEDSTOCK_R2);
    const seedStock = await api.getById(id);

    if (!seedStock || !seedStock.image_key) {
      return c.json(
        {
          success: false,
          error: "Image not found",
        },
        404
      );
    }

    // Get image from R2
    const image = await c.env.SEEDSTOCK_R2.get(seedStock.image_key);
    if (!image) {
      return c.json(
        {
          success: false,
          error: "Image not found in storage",
        },
        404
      );
    }

    // Return image with appropriate headers
    const headers = new Headers();
    image.writeHttpMetadata(headers);
    headers.set("Cache-Control", "public, max-age=31536000");

    return new Response(image.body, {
      headers,
    });
  } catch (error) {
    console.error("Error fetching image:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      500
    );
  }
});

/**
 * POST /api/seedstock/import - Import seed stock from JSON
 * Requires authentication
 */
seedStockRoutes.post("/import", async c => {
  try {
    // TODO: Add authentication check
    const data = await c.req.json();

    if (!Array.isArray(data)) {
      return c.json(
        {
          success: false,
          error: "Expected an array of seed stock entries",
        },
        400
      );
    }

    const api = new SeedStockApi(c.env.SEEDSTOCK_DB);
    const result = await api.importFromJson(data);

    return c.json({
      success: true,
      imported: result.imported,
      errors: result.errors,
    });
  } catch (error) {
    console.error("Error importing seed stock:", error);
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

export default seedStockRoutes;
