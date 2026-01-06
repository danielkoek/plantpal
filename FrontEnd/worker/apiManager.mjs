import { HTTPException } from "hono/http-exception";
import { prettyJSON } from "hono/pretty-json";
import { PlantInfo } from "./models/PlantInfo.mjs";
import { PlantTags } from "./models/PlantTags.mjs";
import { SeedStockApi } from "./models/SeedStock.mjs";
import { OpenAPIHono, z } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import { Users } from "./models/Users.mjs";

/**
 * Description placeholder
 *
 * @type {OpenAPIHono<{Bindings:Env}>}
 */
let apiManager = new OpenAPIHono();
// Use the middleware to serve Swagger UI at /ui
apiManager.get("/swagger-ui", swaggerUI({ url: "/swagger.json" }));
apiManager.use(prettyJSON());
// @ts-ignore
apiManager.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ status: err.status, message: err.message }, 500);
  }
});
apiManager.openAPIRegistry.registerComponent(
  "securitySchemes",
  "AuthorizationBearer",
  { type: "http", scheme: "bearer", bearerFormat: "JWT" }
);
const UnauthorizedInfo = z
  .object({ Reason: z.string() })
  .openapi("UnauthorizedInfo");

apiManager = PlantInfo.AddList(apiManager);
apiManager = PlantInfo.GetDetails(apiManager);
apiManager = PlantInfo.AddDetails(apiManager, UnauthorizedInfo);

apiManager = PlantTags.GetTagDetails(apiManager, UnauthorizedInfo);
apiManager = PlantTags.AddTagDetails(apiManager, UnauthorizedInfo);

apiManager = Users.GetAllUsers(apiManager, UnauthorizedInfo);
apiManager = Users.AddUser(apiManager, UnauthorizedInfo);

apiManager = SeedStockApi.GetAllSeedStock(apiManager);
apiManager = SeedStockApi.GetSeedStockById(apiManager);
apiManager = SeedStockApi.GetCategories(apiManager);
apiManager = SeedStockApi.SearchSeedStock(apiManager);
apiManager = SeedStockApi.GetSowingNow(apiManager);
apiManager = SeedStockApi.ExportSeedStock(apiManager);
apiManager = SeedStockApi.CreateSeedStock(apiManager, UnauthorizedInfo);
apiManager = SeedStockApi.UpdateSeedStock(apiManager, UnauthorizedInfo);
apiManager = SeedStockApi.DeleteSeedStock(apiManager, UnauthorizedInfo);
apiManager = SeedStockApi.ImportSeedStock(apiManager, UnauthorizedInfo);

apiManager.doc("/swagger.json", {
  openapi: "3.1.0",
  info: { version: "1.0.0", title: "PlantPal API" },
});
export default apiManager;
