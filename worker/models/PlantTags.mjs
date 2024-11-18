// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AuthManager } from "../authManager.mjs";

export class PlantTags {
  /**
   * @param {OpenAPIHono<{Bindings: Env;}>} apiManager
   * @returns {OpenAPIHono<{Bindings: Env;}>} - Response object
   * @param {z.ZodSchema } UnauthorizedInfo
   */
  static GetTagDetails(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        method: "get",
        path: "api/plant-tag/details",
        request: {
          query: z.object({
            username: z.string(),
            tag: z.string(),
          }),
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
                    Username: z.string(),
                    Tag: z.string(),
                    CurrentPlantTag: z.string(),
                    Activities: z.array(
                      z
                        .object({ Date: z.date(), Description: z.string() })
                        .openapi("PlantTagActivities")
                    ),
                  })
                  .openapi("PlantTagDetails"),
              },
            },
            description: "Retrieve one tag",
          },
        },
      }),
      async c => {
        const username = (c.req.queries("username") ?? [])[0] ?? "";
        const tag = (c.req.queries("tag") ?? [])[0] ?? "";
        let auth = c.req.header("Authorization");
        if (auth != null) {
          const authJwt = AuthManager.decodeJWT(auth);
          // @ts-ignore
          if (username == authJwt.username) {
            const key = `${username}:${tag}`;
            var keyFound = await c.env.PLANT_TAGS.get(key);
            if (keyFound != null) return c.json(JSON.parse(keyFound), 200);
            return c.json({ Message: "Not found" }, 404);
          } else {
            return c.json({ Reason: "Username does not match" }, 401);
          }
        }
        return c.json({ Reason: "No Authorization header found" }, 401);
      }
    );
    return apiManager;
  }
  /**
   * @param {OpenAPIHono<{Bindings: Env;}>} apiManager
   * @returns {OpenAPIHono<{Bindings: Env;}>} - Response object
   * @param {z.ZodSchema } UnauthorizedInfo
   */
  static AddTagDetails(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        method: "post",
        path: "api/plant-tag/details",
        request: {
          body: {
            content: {
              "application/json": {
                schema: z
                  .object({
                    Username: z.string(),
                    Tag: z.string(),
                    CurrentPlantTag: z.string(),
                    Activities: z.array(
                      z
                        .object({ Date: z.date(), Description: z.string() })
                        .openapi("PlantTagActivities")
                    ),
                  })
                  .openapi("PlantTagDetails"),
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
                    example: "Created",
                  }),
                }),
              },
            },
            description: "Created the item",
          },
        },
      }),
      async c => {
        let auth = c.req.header("Authorization");
        if (auth != null) {
          const authJwt = AuthManager.decodeJWT(auth);
          // @ts-ignore
          if ("dkoek" == authJwt.username) {
            /** @type {PlantTagDetails} */
            // @ts-ignore
            let plantTagInfo = c.req.valid("json");
            const key = `${plantTagInfo.Username}:${plantTagInfo.Tag}`;
            if (
              plantTagInfo.Username != null &&
              plantTagInfo.CurrentPlantTag != null &&
              plantTagInfo.Tag != null &&
              plantTagInfo.Activities != null
            ) {
              await c.env.PLANT_TAGS.put(key, JSON.stringify(plantTagInfo));
              return c.json({ Message: "Created with key:" + key }, 201);
            }
            return c.json({ Message: "Not found" }, 400);
          } else {
            return c.json({ Reason: "Username does not match" }, 401);
          }
        }
        return c.json({ Reason: "No Authorization header found" }, 401);
      }
    );
    return apiManager;
  }
}
