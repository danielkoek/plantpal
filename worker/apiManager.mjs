import { HTTPException } from "hono/http-exception";
import { Hono } from "hono";
import { prettyJSON } from "hono/pretty-json";
import { PlantInfo } from "./models/plant_info.mjs";
import { PlantTags } from "./models/plant_tags.mjs";
import { AuthManager } from "./authManager.mjs";

/**
 * Description placeholder
 *
 * @type {Hono<{Bindings:Env}>}
 */
const apiManager = new Hono();
apiManager.use(prettyJSON());
// @ts-ignore
apiManager.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ status: err.status, message: err.message }, 500);
  }
});
apiManager.get("/plant-info/list", async c => {
  c.json(await PlantInfo.GetListOfPlants(c.env));
});
apiManager.get("/plant-info/details", async c => {
  const genus = (c.req.queries("genus") ?? [])[0] ?? "";
  const cultivar = (c.req.queries("cultivar") ?? [])[0] ?? "";
  c.json(await PlantInfo.GetPlantInfo(c.env, genus, cultivar));
});

apiManager.get("/plant-tag/details", async c => {
  const username = (c.req.queries("username") ?? [])[0] ?? "";
  const tag = (c.req.queries("tag") ?? [])[0] ?? "";
  let auth = c.req.header("Authorization");
  if (auth != null) {
    const authJwt = AuthManager.decodeJWT(auth);
    // @ts-ignore
    if (username == authJwt.username) {
      return c.json(await PlantTags.GetPlantTag(c.env, username, tag));
    }
  }
  return c.notFound();
});

export default apiManager;
