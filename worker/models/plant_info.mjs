// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";

export class PlantInfo {
  /**
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>} - Response object
   */
  static AddList(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/plant-info/list",
        request: {},
        responses: {
          200: {
            content: {
              "application/json": {
                schema: z.array(
                  z
                    .object({
                      name: z.string().openapi({
                        example: "genus/cultivar",
                      }),
                    })
                    .openapi("PlantInfoItem")
                ),
              },
            },
            description: "Retrieve a list of plants",
          },
        },
      }),
      async c => {
        var result = await c.env.PLANT_INFO.list();
        // @ts-ignore
        return c.json(result.keys, 200);
      }
    );
    return apiManager;
  }

  /**
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>} - Response object
   */
  static GetDetails(apiManager) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/plant-info/details",
        request: {
          query: z.object({ genus: z.string(), cultivar: z.string() }),
        },
        responses: {
          404: {
            content: {
              "application/json": {
                schema: z.object({
                  Message: z.string().openapi({
                    example: "Not found",
                  }),
                }),
              },
            },
            description: "Item is not found",
          },
          200: {
            content: {
              "application/json": {
                schema: z
                  .object({
                    Cultivar: z.string().openapi({
                      example: "cultivar",
                    }),
                    Genus: z.string().openapi({
                      example: "cultivar",
                    }),
                    WhatWhen: z.array(
                      z
                        .object({
                          DateFrom: z.date(),
                          DateTo: z.date(),
                          Description: z.string(),
                        })
                        .openapi("WhatWhenPlantInfo")
                    ),
                  })
                  .openapi("PlantInfoDetails"),
              },
            },
            description: "Retrieve a single plant",
          },
        },
      }),
      async c => {
        const genus = (c.req.queries("genus") ?? [])[0] ?? "";
        const cultivar = (c.req.queries("cultivar") ?? [])[0] ?? "";
        const key = `${genus}/${cultivar}`;
        var result = await c.env.PLANT_INFO.get(key);
        if (result != null) return c.json(JSON.parse(result), 200);
        return c.json({ Message: "Not found" }, 404);
      }
    );
    return apiManager;
  }

  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   * @param {string} body
   */
  static async UpdateOrCreatePlantInfo(env, body) {
    /** @type {PlantInfoModel} */
    let plantInfo = JSON.parse(body);
    const key = `${plantInfo.Genus}/${plantInfo.Cultivar}`;
    if (plantInfo.Cultivar != null) {
      await env.PLANT_INFO.put(key, body);
      return new Response("Created with key:" + key, { status: 201 });
    }
    return new Response("Info provided not correct" + key, { status: 201 });
  }
}
