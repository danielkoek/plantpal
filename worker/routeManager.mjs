import Routes from "./Routes.mjs";
import { MethodNotAllowedError, NotFoundError } from "./error.mjs";
import { Manager } from "./manager.mjs";

export class RouteManager extends Manager {
  /**
   * @param {RegExp} regexToTest url to check
   * */
  constructor(regexToTest) {
    super(regexToTest);
  }
  /**
   * @param {Request} _request
   * @param {Fetcher} _staticContent
   * @param {ExecutionContext} _ctx
   * @param {AssetManifestType} _manifest
   * @returns {Promise<Response>} - Response object
   */
  // eslint-disable-next-line no-unused-vars
  async handle(_request, _staticContent, _ctx, _manifest) {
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
