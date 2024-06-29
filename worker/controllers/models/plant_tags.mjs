import { ModelHelper } from "./model_helper.mjs";

export class PlantTags {
  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   * @param {string} body
   */
  static async UpdateOrCreatePlantTag(env, body) {
    /** @type {PlantTagModel} */
    let plantTagInfo = JSON.parse(body);
    const key = `${plantTagInfo.Username}:${plantTagInfo.Tag}`;
    if (
      plantTagInfo.Username != null &&
      plantTagInfo.CurrentPlantTag != null &&
      plantTagInfo.Tag != null &&
      plantTagInfo.Activities != null
    ) {
      await env.PLANT_TAGS.put(key, body);
      return new Response("Created with key:" + key, { status: 201 });
    }
    return new Response("Info provided not correct" + key, { status: 201 });
  }
  /**
   * @returns {Promise<Response>} - Response object
   * @param {Env} env
   * @param {string} username
   * @param {string} tag
   */
  static async GetPlantTagResponse(env, username, tag) {
    const key = `${username}:${tag}`;
    var result = await env.PLANT_TAGS.get(key);
    return ModelHelper.CreateResponseFromJSON(result);
  }
}
