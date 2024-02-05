import __STATIC_CONTENT_MANIFEST from "__STATIC_CONTENT_MANIFEST";

import { AssetManager } from "./assetManager";
import { ProxyManager } from "./proxyManager";

const MANIFEST = JSON.parse(__STATIC_CONTENT_MANIFEST);
const assetManager = new AssetManager();
const proxyManager = new ProxyManager();

export default {
  /**
   * @param {Request} request
   * @param {Env} env
   * @param {ExecutionContext} ctx
   * @returns {Promise<Response>} - Response object
   */
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);

      // if it needs to be proxied, do so
      if (proxyManager.needsProxy(url)) {
        return await proxyManager.handleProxy(
          request,
          env.API_HOSTNAME,
          env.ORIGIN,
          ctx.waitUntil.bind(ctx)
        );
      }

      // let's always do a check to the backend whenever somebody is hitting
      if (url.pathname.startsWith("/neuron")) {
        const response = await proxyManager.handleProxy(
          request,
          env.API_HOSTNAME,
          env.ORIGIN,
          ctx.waitUntil.bind(ctx)
        );

        if (response.status !== 200) {
          return response;
        }
      }

      const response = await assetManager.handleAsset(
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
