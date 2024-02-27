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
      return new Response(JSON.stringify(routes), {
        headers: {
          "content-type": "application/json;charset=UTF-8",
        },
      });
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
