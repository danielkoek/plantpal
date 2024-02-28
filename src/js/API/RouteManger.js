import { getSessionData, setSessionData } from "../Service/StorageManager.js";
import RouteApi from "./RouteApi.js";

export default class RouteManager {
  constructor() {
    this.key = "routes";
    this.routeApi = new RouteApi();
  }
  getRoutes() {
    if (getSessionData(this.key) == null) {
      setSessionData(this.key, this.routeApi.GetRoutes());
      setTimeout(() => {
        setSessionData(this.key, this.routeApi.GetRoutes());
      }, 10000);
    }

    return getSessionData(this.key);
  }
}
