import { encodeBase64Url } from "./encode.mjs";
import { MethodNotAllowedError, NotFoundError } from "./error.mjs";
const key = "BLA";

export class AuthManager {
  /**
   * @param {unknown} part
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
   * @param {Request} _request
   * @returns {Promise<Response>} - Response object
   */
  // eslint-disable-next-line no-unused-vars
  async handle(_request) {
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
        email: "bla@bla.com",
        LoginName: "",
        oid: "",
        exp: Math.round(Date.now() / 1000 + 3600),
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
