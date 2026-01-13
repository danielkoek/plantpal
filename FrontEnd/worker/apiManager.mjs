import { HTTPException } from "hono/http-exception";
import { prettyJSON } from "hono/pretty-json";
import { PlantInfo } from "./models/PlantInfo.mjs";
import { PlantTags } from "./models/PlantTags.mjs";
import { SeedStockRoutes } from "./models/SeedStockRoutes.mjs";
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

// Register specific routes before parameterized routes
apiManager = SeedStockRoutes.GetAllSeedStock(apiManager);
apiManager = SeedStockRoutes.GetCategories(apiManager);
apiManager = SeedStockRoutes.SearchSeedStock(apiManager);
apiManager = SeedStockRoutes.GetSowingNow(apiManager);
apiManager = SeedStockRoutes.ExportSeedStock(apiManager);
apiManager = SeedStockRoutes.ImportSeedStock(apiManager, UnauthorizedInfo);
// Parameterized routes must come after specific routes
apiManager = SeedStockRoutes.GetSeedStockById(apiManager);
apiManager = SeedStockRoutes.GetSeedStockImage(apiManager);
apiManager = SeedStockRoutes.CreateSeedStock(apiManager, UnauthorizedInfo);
apiManager = SeedStockRoutes.UpdateSeedStock(apiManager, UnauthorizedInfo);
apiManager = SeedStockRoutes.DeleteSeedStock(apiManager, UnauthorizedInfo);

apiManager.doc("/swagger.json", {
  openapi: "3.1.0",
  info: { version: "1.0.0", title: "PlantPal API" },
});
export default apiManager;
