import { PlantInfoController } from "./controllers/plantInfoController.mjs";
import { PlantTagController } from "./controllers/plantTagController.mjs";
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
      const { pathname } = new URL(request.url);
      if (
        pathname.startsWith("/api/plant-info/list") &&
        request.method == "GET"
      )
        return await new PlantInfoController(env).GetPlantList(request);
      if (
        pathname.startsWith("/api/plant-info/details") &&
        request.method == "GET"
      )
        return await new PlantInfoController(env).GetDetails(request);
      if (
        pathname.startsWith("/api/plant-info/details") &&
        request.method == "POST"
      )
        return await new PlantInfoController(env).AddNewPlantInfo(request);
      if (
        pathname.startsWith("/api/plant-tag/details") &&
        request.method == "GET"
      )
        return await new PlantTagController(env).GetDetails(request);

      if (
        pathname.startsWith("/api/plant-tag/details") &&
        request.method == "POST"
      )
        return await new PlantTagController(env).PostDetails(request);

      return new Response("Unknown route", { status: 404 });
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
