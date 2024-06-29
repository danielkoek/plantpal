import { AuthManager } from "../authManager.mjs";
import { PlantTags } from "./models/plant_tags.mjs";
import { ControllerBase } from "./controllerBase.mjs";

export class PlantTagController extends ControllerBase {
  /**
   * @param {Request} request
   * @returns {Promise<Response>} - Response object
   */
  async GetDetails(request) {
    const { searchParams } = new URL(request.url);
    const authJwt = AuthManager.decodeJWT(
      request.headers.get("Authorization") ?? ""
    );
    const username = searchParams.get("user") ?? "";
    const tag = searchParams.get("tag") ?? "";

    // @ts-ignore
    if (username == authJwt.username && request.method == "GET") {
      return await PlantTags.GetPlantTagResponse(this.env, username, tag);
    }
    return new Response("Invalid request", { status: 401 });
  }
  /**
   * @param {Request} request
   * @returns {Promise<Response>} - Response object
   */
  async PostDetails(request) {
    const authJwt = AuthManager.decodeJWT(
      request.headers.get("Authorization") ?? ""
    );
    if (
      // @ts-ignore
      authJwt.username == "dkoek" &&
      request.method == "POST"
    ) {
      return await PlantTags.UpdateOrCreatePlantTag(
        this.env,
        await request.text()
      );
    }
    return new Response("Invalid request", { status: 401 });
  }
}
