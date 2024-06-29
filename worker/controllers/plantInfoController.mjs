import { AuthManager } from "../authManager.mjs";
import { PlantInfo } from "./models/plant_info.mjs";
import { ControllerBase } from "./controllerBase.mjs";

export class PlantInfoController extends ControllerBase {
  /**
   * @param {Request} request
   * @returns {Promise<Response>} - Response object
   */
  async GetDetails(request) {
    const { searchParams } = new URL(request.url);

    const genus = searchParams.get("genus") ?? "";
    const cultivar = searchParams.get("cultivar") ?? "";

    return await PlantInfo.GetPlantInfo(this.env, genus, cultivar);
  }
  /**
   * @param {Request} request
   * @returns {Promise<Response>} - Response object
   */
  async AddNewPlantInfo(request) {
    const authJwt = AuthManager.decodeJWT(
      request.headers.get("Authorization") ?? ""
    );
    if (
      // @ts-ignore
      authJwt.username == "dkoek" &&
      request.method == "POST"
    ) {
      return await PlantInfo.UpdateOrCreatePlantInfo(
        this.env,
        await request.text()
      );
    }
    return new Response("Invalid request", { status: 401 });
  }
  /**
   * @param {Request} _request
   * @returns {Promise<Response>} - Response object
   */
  // eslint-disable-next-line no-unused-vars
  async GetPlantList(_request) {
    return await PlantInfo.GetListOfPlants(this.env);
  }
}
