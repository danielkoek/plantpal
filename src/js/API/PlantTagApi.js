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
   * @returns {Promise<Object | undefined>} info
   * @param {string} user User that is currently signed in
   * @param {string} tag Yhe tag, number
   */
  async getDetail(user, tag) {
    let params = new URLSearchParams();
    if (tag) params.append("tag", tag);
    if (user) params.append("user", user);
    let url = "/api/plant-tag/details?" + params;
    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }
  /**
   * @async Gets the plant tag details
   * @returns {Promise<Object | undefined>} info
   * @param {PlantTagDetails} plantTag
   */
  async setDetail(plantTag) {
    let url = "/api/plant-tag/details";
    return await this.Post(url, plantTag);
  }
}
