/**
 * Retrieves current data from the system (composite Transport records)
 */
import AuthenticatedApiBase from "./AuthenticatedApiBase.js";
import AuthManager from "./AuthManager.js";
export default class PlantTagService extends AuthenticatedApiBase {
  constructor() {
    super();
    this.authManager = new AuthManager();
  }
  /**
   * @async Gets the plant tag details
   * @returns {Promise<string>} info
   * @param {string} user User that is currently signed in
   * @param {string} tag Yhe tag, number
   */
  async getPlantTagDetail(user, tag) {
    let params = new URLSearchParams();
    if (tag) params.append("tag", tag);
    if (user) params.append("user", user);
    let url = "/api/plant-tag/details?" + params;
    console.log(user, tag);
    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }
}
