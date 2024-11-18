// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AuthManager } from "../authManager.mjs";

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
   * @param {OpenAPIHono<{Bindings: Env;}>} apiManager
   * @returns {OpenAPIHono<{Bindings: Env;}>} - Response object
   * @param {z.ZodSchema} UnauthorizedInfo
   */
  static AddDetails(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "post",
        path: "api/plant-info/details",
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        request: {
          body: {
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
          },
        },
        responses: {
          401: {
            content: {
              "application/json": {
                schema: UnauthorizedInfo,
              },
            },
            description: "Unauthorized to view this content",
          },
          400: {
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
          201: {
            content: {
              "application/json": {
                schema: z.object({
                  Message: z.string().openapi({
                    example: "Not found",
                  }),
                }),
              },
            },
            description: "Retrieve a single plant",
          },
        },
      }),
      async c => {
        /** @type {PlantInfoDetails} */
        // @ts-ignore
        let plantInfo = c.req.valid("json");
        let auth = c.req.header("Authorization");
        if (auth != null) {
          const authJwt = AuthManager.decodeJWT(auth);
          // @ts-ignore
          if ("dkoek" == authJwt.username) {
            const key = `${plantInfo.Genus}/${plantInfo.Cultivar}`;
            if (plantInfo.Cultivar != null) {
              await c.env.PLANT_INFO.put(key, JSON.stringify(plantInfo));
              return c.json({ Message: "Created with key:" + key }, 201);
            }
            return c.json({ Message: "Something went wrong" + key }, 400);
          }
        }
        return c.json({ Reason: "No Authorization header found" }, 401);
      }
    );
    return apiManager;
  }
}
