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
    return await this.routeApi.GetRoutes();
  }
}
