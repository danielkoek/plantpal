import apiManager from "./apiManager.mjs";
import { AuthManager } from "./authManager.mjs";
import { prettyJSON } from "hono/pretty-json";
import Routes from "./Routes.mjs";
import { Hono } from "hono";

/**
 * Description placeholder
 *
 * @type {Hono<{Bindings:Env}>}
 */
const app = new Hono();
app.use(prettyJSON());

app.get("/routes.json", async c => {
  let routes = Routes.getRoutes;
  // add plant routes!
  let plants = (await c.env.PLANT_INFO.list()).keys;
  /**
   * * @type {Route}
   */
  let plantRoute = {
    name: "Plants",
    uriPattern: "^/plant$",
    roles: [],
    routes: [],
  };
  plants.forEach(plantItem => {
    let [genus, cultivar] = plantItem.name.split("/");
    let GenusRoute = plantRoute.routes?.find(x => x.name == genus);
    /**
     * * @type {Route}
     */
    let route = {
      name: cultivar,
      link: "/plant/" + genus + "/" + cultivar,
      js: "../Pages/PlantPage.js",
      uriPattern: "^/plant/" + genus + "/" + cultivar + "$",
      roles: [],
    };
    if (GenusRoute) GenusRoute.routes?.push(route);
    else
      plantRoute.routes?.push({
        name: genus,
        uriPattern: "^/plant/" + genus + "$",
        roles: [],
        routes: [route],
      });
  });
  routes.push(plantRoute);
  let auth = c.req.header("Authorization");
  if (auth != null) {
    const authJwt = AuthManager.decodeJWT(auth);
    routes = routes.filter(x =>
      x.roles.filter(y => authJwt.roles.some(r => y == r))
    );
    // if the user is logged in, we can safely let him keep the routes for 2 min
    // but we give it a long time to revalidate, because it is likely not a issue
    return c.json(routes, 200, {
      "Cache-Control": "private, max-age=120, stale-while-revalidate=86400",
    });
  }

  // user is not logged in yet, so we don't know when the user is going to log in, give it only one second to refresh
  return c.json(
    routes.filter(x => x.roles.length == 0),
    200,
    { "Cache-Control": "private, max-age=1" }
  );
});
app.route("/", apiManager);
app.post("/auth/google/token", async c => {
  const body = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    client_secret: c.env.GOOGLE_CLIENT_SECRET,
    redirect_uri: (c.req.queries("redirect_uri") ?? [])[0] ?? "",
    code: (c.req.queries("code") ?? [])[0] ?? "",
    grant_type: "authorization_code",
  });
  let googleResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body,
  });
  let response = await googleResponse.json();
  const info = AuthManager.decodeGoogleJWT(response.id_token);
  let alg = {
    name: "HMAC",
    hash: {
      name: "SHA-256",
    },
  };
  let keyImport = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(c.env.JWT_TOKEN_KEY),
    alg,
    false,
    ["sign"]
  );
  const encodedPayload = AuthManager.encodeJwtPart({
    email: info.email,
    LoginName: info.name,
    username: info.email == "contact@danielkoek.net" ? "dkoek" : "unknown",
    oid: "",
    exp: Math.round(Date.now() / 1000 + 3600),
    roles: ["admin"],
  });
  const encodedHeader = AuthManager.encodeJwtPart({
    alg: "HS256",
    typ: "JWT",
  });
  const partialToken = `${encodedHeader}.${encodedPayload}`;
  const signaturePart = await crypto.subtle.sign(
    alg,
    keyImport,
    new TextEncoder().encode(partialToken)
  );
  const signature = AuthManager.encodeSignaturePart(signaturePart);
  return c.json({
    access_token: `${partialToken}.${signature}`,
    token_type: "",
    expires_in: "",
  });
});

app.all("*", async c => {
  const response = await c.env.ASSETS.fetch(c.req.url);

  // If asset not found (404), serve index.html for SPA routing
  if (response.status === 404) {
    const indexUrl = new URL(c.req.url);
    indexUrl.pathname = "/index.html";
    return await c.env.ASSETS.fetch(indexUrl.toString());
  }

  return response;
});

export default app;
