import { HTTPException } from "hono/http-exception";
import { prettyJSON } from "hono/pretty-json";
import { PlantInfo } from "./models/plant_info.mjs";
import { PlantTags } from "./models/plant_tags.mjs";
import { AuthManager } from "./authManager.mjs";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";

/**
 * Description placeholder
 *
 * @type {OpenAPIHono<{Bindings:Env}>}
 */
const apiManager = new OpenAPIHono();
// Use the middleware to serve Swagger UI at /ui
apiManager.get("/swagger-ui", swaggerUI({ url: "/swagger.json" }));
apiManager.use(prettyJSON());
// @ts-ignore
apiManager.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ status: err.status, message: err.message }, 500);
  }
});
apiManager.openAPIRegistry.registerComponent("securitySchemes", "Bearer", {
  type: "http",
  scheme: "bearer",
});
const UnauthorizedInfo = z
  .object({
    Reason: z.string(),
  })
  .openapi("UnauthorizedInfo");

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
    return c.json(await PlantInfo.GetListOfPlants(c.env), 200);
  }
);
apiManager.openapi(
  createRoute({
    method: "get",
    path: "api/plant-info/details",
    request: {
      query: z.object({ genus: z.string(), cultivar: z.string() }),
    },
    responses: {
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
    return c.json(await PlantInfo.GetPlantInfo(c.env, genus, cultivar), 200);
  }
);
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
        return c.json(await PlantTags.GetPlantTag(c.env, username, tag), 200);
      } else {
        return c.json({ Reason: "Username does not match" }, 401);
      }
    }
    return c.json({ Reason: "No Authorization header found" }, 401);
  }
);

apiManager.doc("/swagger.json", {
  openapi: "3.0.0",
  info: {
    version: "1.0.0",
    title: "PlantPal API",
  },
});
export default apiManager;
