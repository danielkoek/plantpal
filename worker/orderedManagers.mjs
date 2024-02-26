// for typing
// eslint-disable-next-line no-unused-vars
import { Manager } from "./manager.mjs";

export class OrderedManager {
  /**
   * @param {Array<Manager>} managers
   * */
  constructor(managers) {
    this.managers = managers;
  }
  /**
   * @param {Request} request
   * @param {Fetcher} staticContent
   * @param {ExecutionContext} ctx
   * @param {AssetManifestType} manifest
   * @returns {Promise<Response>} - Response object
   */
  async getResponse(request, staticContent, ctx, manifest) {
    const url = new URL(request.url);
    const manager = this.managers.find(x => x.test(url));
    if (manager) {
      return await manager.handle(request, staticContent, ctx, manifest);
    }
    console.log(url.pathname);
    return new Response("No handler found", { status: 404 });
  }
}
