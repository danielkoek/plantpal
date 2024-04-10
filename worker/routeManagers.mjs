// for typing
// eslint-disable-next-line no-unused-vars
import { AssetManager } from "./assetManager.mjs";
import { FrontendRouteManager } from "./frontendRouteManager.mjs";
import { ApiManager } from "./apiManager.mjs";
import { AuthManager } from "./authManager.mjs";
const frontendRouteManager = new FrontendRouteManager();
const assetManager = new AssetManager();
const apiManager = new ApiManager();
const authManager = new AuthManager();
export class RouteManager {
  constructor() {}
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>} - Response object
   */
  async getResponse(request, env) {
    const url = new URL(request.url);
    if (AssetManager.test(url)) return assetManager.handle(request, env);
    if (AuthManager.test(url)) return authManager.handle(request);
    if (ApiManager.test(url)) return apiManager.handle(request);
    if (FrontendRouteManager.test(url))
      return frontendRouteManager.handle(request);

    // last step will always to try assetmanager
    return assetManager.handle(request, env);
  }
}
