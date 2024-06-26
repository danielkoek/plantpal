import { AuthManager } from "./authManager.mjs";
import { MethodNotAllowedError, NotFoundError } from "./error.mjs";

export class ApiManager {
  /**
   * Very simple test, if routes.json then true
   * @param {URL} url url to check
   * @returns {boolean} It does need to be proxied
   */
  static test(url) {
    return url.pathname.startsWith("/api");
  }
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>} - Response object
   */
  async handle(request, env) {
    try {
      const { pathname, searchParams } = new URL(request.url);
      if (!pathname.startsWith("/api/plant-tag"))
        return new Response("NAH", { status: 404 });
      const authJwt = AuthManager.decodeJWT(
        request.headers.get("Authorization") ?? ""
      );
      let result = null;
      const username = searchParams.get("user");
      // @ts-ignore have to sort out how to do the username
      if (username == authJwt.username && request.method == "GET") {
        result = await env.PLANT_TAGS.get(authJwt.email);
      }
      if (result === null) {
        return new Response("Value not found", { status: 404 });
      }
      var body = JSON.stringify(result);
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
