/**
 * Retrieves current data from the system (composite Transport records)
 */
import AuthenticatedApiBase from "./AuthenticatedApiBase.js";
import AuthManager from "./AuthManager.js";
export default class PlantInfoService extends AuthenticatedApiBase {
  constructor() {
    super();
    this.authManager = new AuthManager();
  }
  /**
   * @async Gets the plant tag details
   * @returns {Promise<Object | undefined>} info
   * @param {PlantInfoDetails} plantInfo User that is currently signed in
   */
  async SetPlantInfoDetails(plantInfo) {
    let url = "/api/plant-info/details";
    return await this.Post(url, plantInfo);
  }
  /**
   * @async Gets the plant tag details
   * @returns {Promise<Object | undefined>} info
   * @param {string} genus User that is currently signed in
   * @param {string} cultivar Yhe tag, number
   */
  async GetPlantInfoDetails(genus, cultivar) {
    let params = new URLSearchParams();
    if (genus) params.append("genus", genus);
    if (cultivar) params.append("cultivar", cultivar);
    let url = "/api/plant-info/details?" + params;
    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }
  /**
   * @async Gets the plant tag details
   * @returns {Promise<KVNamespaceListKey<string,string>[]| undefined>} info
   */
  async GetAllPlantsAvailable() {
    let url = "/api/plant-info/list";
    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }
}
