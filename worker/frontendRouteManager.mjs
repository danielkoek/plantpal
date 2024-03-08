import Routes from "./Routes.mjs";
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
   * @param {Request} _request
   * @returns {Promise<Response>} - Response object
   */
  // eslint-disable-next-line no-unused-vars
  async handle(_request) {
    try {
      let routes = Routes.getRoutes;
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
