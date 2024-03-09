import { RouteManager } from "./routeManagers.mjs";
const routeManager = new RouteManager();
export default {
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>} - Response object
   */
  async fetch(request, env) {
    try {
      let response = await routeManager.getResponse(request, env);
      return response;
    } catch (/**@type {any} */ e) {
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
