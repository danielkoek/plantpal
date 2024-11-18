import apiManager from "./apiManager.mjs";
import { AuthManager } from "./authManager.mjs";
import { prettyJSON } from "hono/pretty-json";
import Routes from "./Routes.mjs";
import { Hono } from "hono";

const key = "BLA";
/**
 * Description placeholder
 *
 * @type {Hono<{Bindings:Env}>}
 */
const app = new Hono();
app.use(prettyJSON());

app.get("/routes.json", c => {
  let routes = Routes.getRoutes;
  let auth = c.req.header("Authorization");
  if (auth != null) {
    const authJwt = AuthManager.decodeJWT(auth);
    if (authJwt) {
      routes = routes.filter(x => x.roles?.filter(y => y == authJwt.email));
      // if the user is logged in, we can safely let him keep the routes for 2 min
      // but we give it a long time to revalidate, because it is likely not a issue
      return c.json(routes, 200, {
        "Cache-Control": "private, max-age=120, stale-while-revalidate=86400",
      });
    }
    // do something with the roles
  } else {
    routes = routes.filter(x => x.roles == null);
  }
  // user is not logged in yet, so we don't know when the user is going to log in, give it only one second to refresh
  return c.json(routes, 200, { "Cache-Control": "private, max-age=1" });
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
  const info = AuthManager.decodeJWT(response.id_token);
  let alg = {
    name: "HMAC",
    hash: {
      name: "SHA-256",
    },
  };
  let keyImport = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    alg,
    false,
    ["sign"]
  );
  const encodedPayload = AuthManager.encodeJwtPart({
    email: info.email,
    // @ts-ignore
    LoginName: info.name,
    username: info.email == "contact@danielkoek.net" ? "dkoek" : "unknown",
    oid: "",
    exp: Math.round(Date.now() / 1000 + 3600),
    role: [],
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
  return await c.env.ASSETS.fetch(c.req.url);
});

export default app;
