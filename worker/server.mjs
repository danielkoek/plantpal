import __STATIC_CONTENT_MANIFEST from "__STATIC_CONTENT_MANIFEST";

import { AssetManager } from "./assetManager.mjs";
import { RouteManager } from "./routeManager.mjs";
import { OrderedManager } from "./orderedManagers.mjs";

const MANIFEST = JSON.parse(__STATIC_CONTENT_MANIFEST);

const routeManager = new RouteManager(new RegExp("routes.json", "g"));
const assetManager = new AssetManager(null);
const orderedManager = new OrderedManager([routeManager, assetManager]);
export default {
  /**
   * @param {Request} request
   * @param {Env} env
   * @param {ExecutionContext} ctx
   * @returns {Promise<Response>} - Response object
   */
  async fetch(request, env, ctx) {
    try {
      let response = await orderedManager.getResponse(
        request,
        env.__STATIC_CONTENT,
        ctx,
        MANIFEST
      );
      return response;
    } catch (e) {
      const stackTrace =
        e.stack && e.message != e.stack
          ? `<b>StackTrace:</b> ${e.stack} <br><br>`
          : null;
      const message = `
        <b>Name:</b> ${e.name} <br><br>
        <b>Message:</b> ${e.message || e.toString()} <br><br>
        ${stackTrace}
        `;
      console.error(e);
      return new Response(message, {
        headers: { "Content-Type": "text/html;charset=utf-8" },
        status: 500,
      });
    }
  },
};
