import { ModelHelper } from "./model_helper.mjs";

export class PlantInfo {
  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   * @param {string} body
   */
  static async UpdateOrCreatePlantInfo(env, body) {
    /** @type {PlantInfoModel} */
    let plantInfo = JSON.parse(body);
    const key = `${plantInfo.Genus}/${plantInfo.Cultivar}`;
    if (plantInfo.Cultivar != null) {
      await env.PLANT_INFO.put(key, body);
      return new Response("Created with key:" + key, { status: 201 });
    }
    return new Response("Info provided not correct" + key, { status: 201 });
  }
  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   * @param {string} genus
   * @param {string} name
   */
  static async GetPlantInfo(env, genus, name) {
    const key = `${genus}/${name}`;
    var result = await env.PLANT_INFO.get(key);
    return ModelHelper.CreateResponseFromJSON(result);
  }
  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   */
  static async GetListOfPlants(env) {
    var result = await env.PLANT_INFO.list();
    return ModelHelper.CreateResponseFromJSON(JSON.stringify(result.keys));
  }
}
