// eslint-disable-next-line no-unused-vars
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { AuthManager } from "../authManager.mjs";

export class Users {
  /**
   * @param {OpenAPIHono<{Bindings:Env}>} apiManager
   * @returns {OpenAPIHono<{Bindings:Env}>} - Response object
   * @param {z.ZodSchema} UnauthorizedInfo
   */
  static GetAllUsers(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "get",
        path: "api/users",
        security: [
          {
            AuthorizationBearer: [],
          },
        ],
        request: {},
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
                  .array(
                    z.object({
                      Username: z.string().openapi({
                        example: "test",
                      }),
                      FullName: z.string().openapi({
                        example: "Test User",
                      }),
                      Email: z.string().openapi({
                        example: "test@test.com",
                      }),
                      Roles: z.array(
                        z.string().openapi({
                          example: "admin",
                        })
                      ),
                    })
                  )
                  .openapi("users"),
              },
            },
            description: "Retrieve a single plant",
          },
        },
      }),
      async c => {
        var result = await c.env.USERS.get("users");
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
  static AddUser(apiManager, UnauthorizedInfo) {
    apiManager.openapi(
      createRoute({
        method: "post",
        path: "api/users",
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
                  Username: z.string().openapi({
                    example: "test",
                  }),
                  FullName: z.string().openapi({
                    example: "Test User",
                  }),
                  Email: z.string().openapi({
                    example: "test@test.com",
                  }),
                  Roles: z.array(
                    z.string().openapi({
                      example: "admin",
                    })
                  ),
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
        let users = c.req.valid("json");
        let auth = c.req.header("Authorization");
        if (auth != null) {
          const authJwt = AuthManager.decodeJWT(auth);
          // @ts-ignore
          if ("dkoek" == authJwt.username) {
            const key = `users`;
            // if (plantInfo.Cultivar != null) {
            //   await c.env.USERS.put(key, JSON.stringify(plantInfo));
            //   return c.json({ Message: "Created with key:" + key }, 201);
            // }
            return c.json({ Message: "Something went wrong" + key }, 400);
          }
        }
        return c.json({ Reason: "No Authorization header found" }, 401);
      }
    );
    return apiManager;
  }
}
