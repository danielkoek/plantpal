// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AuthManager } from "../authManager.mjs";

export class PlantTags {
  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   * @param {string} body
   */
  static async UpdateOrCreatePlantTag(env, body) {
    /** @type {PlantTagModel} */
    let plantTagInfo = JSON.parse(body);
    const key = `${plantTagInfo.Username}:${plantTagInfo.Tag}`;
    if (
      plantTagInfo.Username != null &&
      plantTagInfo.CurrentPlantTag != null &&
      plantTagInfo.Tag != null &&
      plantTagInfo.Activities != null
    ) {
      await env.PLANT_TAGS.put(key, body);
      return new Response("Created with key:" + key, { status: 201 });
    }
    return new Response("Info provided not correct" + key, { status: 201 });
  }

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
            Bearer: [],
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
            const result = await PlantTags.GetPlantTag(c.env, username, tag);
            if (result != null) return c.json(result, 200);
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
   * @returns {Promise<PlantTagModel | null>} - Response object
   * @param {Env} env
   * @param {string} username
   * @param {string} tag
   */
  static async GetPlantTag(env, username, tag) {
    const key = `${username}:${tag}`;
    var result = await env.PLANT_TAGS.get(key);
    if (result != null) return JSON.parse(result);
    return null;
  }
}
