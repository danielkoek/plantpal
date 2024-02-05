import { AssetManager } from "./assetManager.mjs";

export class ProxyManager {
  /**
   * check if path contains elements indicating that it needs to be proxied
   * @param {URL} url url to check
   * @returns {boolean} It does need to be proxied
   */
  needsProxy(url) {
    //redirect api's to the internal tunnel
    if (
      url.pathname.startsWith("/neuron/api") ||
      url.pathname.startsWith("/identity") ||
      url.pathname.startsWith("/signin-oidc") ||
      url.pathname.startsWith("/signout-oidc") ||
      url.pathname.startsWith("/signout-callback-oidc") ||
      url.pathname.startsWith("/geoserver")
    ) {
      return true;
    }

    return false;
  }

  static shouldCache(url) {
    // Cache if geoserver and not a pand_verschil layer
    if (url.pathname.startsWith("/geoserver")) {
      const layer = url.searchParams.get("LAYERS");

      if (layer && !layer.includes("pand_verschil")) {
        return true;
      }
    }

    return false;
  }
  /**
   * check if path contains elements indicating that it needs to be proxied
   * @param {Request} request url to check
   * @param {string} apiHostName url to check
   * @param {string | null} origin url to check
   * @param {(promise: Promise<any>) => void} waitUntil url to check
   * @returns {boolean} It does need to be proxied
   */
  async handleProxy(request, apiHostName, origin, waitUntil) {
    const url = new URL(request.url);
    const newUrl = new URL(url);
    newUrl.hostname = apiHostName;
    newUrl.protocol = "https:";
    request = new Request(newUrl.toString(), request);
    origin = origin ?? url.host;
    request.headers.set("Origin", origin);
    const assetManager = new AssetManager();
    let response = ProxyManager.shouldCache(url)
      ? await assetManager.getResponseFromCache(request)
      : null;

    if (!response) {
      response = await fetch(request);
    }

    // Recreate the response so you can modify the headers
    response = new Response(response.body, response);
    // Set CORS headers
    response.headers.set("Access-Control-Allow-Origin", origin);
    // Append to/Add Vary header so browser will cache response correctly
    response.headers.append("Vary", "Origin");

    // check if needs to cache
    if (ProxyManager.shouldCache(url)) {
      // geo-server will come up with it's own etag, but we don't know how so we just remove them
      response.headers.delete("ETag");
      assetManager.setCache(
        request,
        response,
        decodeURIComponent(`${url.pathname}?${url.searchParams}`),
        3600,
        waitUntil
      );
    }

    // redirect always to original url
    if (response.status === 302) {
      response.headers.set(
        "location",
        response.headers
          .get("location")
          .replace(
            /https:\/\/(.*?)neurongeocloud.nl\//g,
            `https://${url.host}/`
          )
      );
    }

    return response;
  }
}
