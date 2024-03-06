import {
  getSessionData,
  removeSessionData,
  setSessionData,
} from "../Service/StorageManager.js";
import RouteApi from "./RouteApi.js";

export default class RouteManager {
  constructor() {
    this.key = "routes";
    this.routeApi = new RouteApi();
  }

  /**
   * Gets the current routes available
   * @async
   * @returns {Promise<Array<Route>>}
   */
  async getRoutes() {
    let routes = getSessionData(this.key);
    if (routes == null || routes == []) {
      let currentRoutes = await this.routeApi.GetRoutes();
      if (Array.isArray(currentRoutes)) {
        setSessionData(this.key, currentRoutes);
        routes = currentRoutes;
      } else {
        console.error(
          "Returning null cause did not get the array we expected",
          currentRoutes
        );
      }
    }
    // after 30 seconds we will remove the routes, this ensures that routes are not reused for too long
    setTimeout(() => {
      removeSessionData(this.key);
    }, 30_000);
    return routes;
  }
}
