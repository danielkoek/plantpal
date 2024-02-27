/**
 * Retrieves current data from the system (composite Lookup records)
 */

import AuthenticatedApiBase from "./AuthenticatedApiBase.js";
import AuthManager from "./AuthManager.js";
export default class RouteApi extends AuthenticatedApiBase {
  constructor() {
    super();
    this.authManager = new AuthManager();
  }
  /**
   * @async
   * @returns {Promise<Array<Route>>}
   */
  async GetRoutes(propagate = true) {
    const url = `${window.location.href}routes.json`;
    const routes = this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
    if (!routes) {
      console.error("Error getting routes");
      return [];
    }
    if (propagate) {
      window.dispatchEvent(
        new CustomEvent("new-routes", {
          detail: {
            routes: routes,
          },
        })
      );
    }
    return routes;
  }
}
