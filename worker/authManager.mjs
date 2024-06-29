import { encodeBase64Url } from "./encode.mjs";
import { MethodNotAllowedError, NotFoundError } from "./error.mjs";
const key = "BLA";
export class AuthManager {
  /**
   *@param {string} jwt

   *@returns {googleJwt|jwt} - jwtToken
   */
  static decodeJWT(jwt) {
    var base64Url = jwt.split(".")[1];
    var base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    var jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
    return JSON.parse(jsonPayload);
  }
  /**
   * @param {jwt|jwtHeader} part
   * @returns {string}
   */
  static encodeJwtPart = part =>
    encodeBase64Url(new TextEncoder().encode(JSON.stringify(part))).replace(
      /=/g,
      ""
    );

  /**

   * @param {ArrayBufferLike} buf
   * @returns {string}
   */
  static encodeSignaturePart = buf => encodeBase64Url(buf).replace(/=/g, "");
  /**
   * Very simple test, if routes.json then true
   * @param {URL} url url to check
   * @returns {boolean} It does need to be proxied
   */
  static test(url) {
    return url.pathname.startsWith("/auth");
  }
  /**
   * @param {Request} request
   *   @param {Env} env
   * @returns {Promise<Response>} - Response object
   */

  async handle(request, env) {
    let params = new URL(request.url).searchParams;
    let googleResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: params.get("redirect_uri") ?? "",
        code: params.get("code") ?? "",
        grant_type: "authorization_code",
      }),
    });
    const info = AuthManager.decodeJWT((await googleResponse.json()).id_token);
    try {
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
      var body = JSON.stringify({
        access_token: `${partialToken}.${signature}`,
        token_type: "",
        expires_in: "",
      });
      var response = new Response(body);
      response.headers.set("Content-Type", "application/json;charset=UTF-8");
      response.headers.set("Accept-Ranges", "bytes");
      response.headers.set("Content-Length", body.length.toString());
      response.headers.set("Cache-Control", `private, max-age=10`);
      return response;
    } catch (error) {
      if (
        error instanceof MethodNotAllowedError ||
        error instanceof NotFoundError
      ) {
        return new Response("Not Found", { status: 404 });
      }

      throw error;
    }
  }
}
