import Routes from "./Routes.mjs";
import { AuthManager } from "./authManager.mjs";
import { MethodNotAllowedError, NotFoundError } from "./error.mjs";

export class FrontendRouteManager {
  /**
   * Very simple test, if routes.json then true
   * @param {URL} url url to check
   * @returns {boolean} It does need to be proxied
   */
  static test(url) {
    return url.pathname.endsWith("routes.json");
  }
  /**
   * @param {Request} request
   * @returns {Promise<Response>} - Response object
   */
  async handle(request) {
    try {
      let routes = Routes.getRoutes;
      let auth = request.headers.get("Authorization");
      if (auth != null) {
        const authJwt = AuthManager.decodeJWT(auth);
        if (authJwt) {
          routes = routes.filter(x => x.roles?.filter(y => y == authJwt.email));
        }
        // do something with the roles
      } else {
        routes = routes.filter(x => x.roles == null);
      }
      var body = JSON.stringify(routes);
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
