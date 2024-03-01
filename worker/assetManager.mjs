import __STATIC_CONTENT_MANIFEST from "__STATIC_CONTENT_MANIFEST";
import {
  MethodNotAllowedError,
  InternalError,
  NotFoundError,
} from "./error.mjs";
import { Manager } from "./manager.mjs";

export class AssetManager extends Manager {
  constructor() {
    super(null);
    /**
     * someProperty is an example property that is set to `true`
     * @type {AssetManifestType}
     * @public
     */
    this.manifest = JSON.parse(__STATIC_CONTENT_MANIFEST);
    /**
     * @type {Options}
     * @public
     */
    this.options = {
      defaultMimeType: "text/plain",
      defaultDocument: "index.html",
    };
  }
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>} - Response object
   */
  async handle(request, env) {
    try {
      return await this.getAssetFromKV(request, env);
    } catch (error) {
      if (
        error instanceof MethodNotAllowedError ||
        error instanceof NotFoundError
      ) {
        return new Response("Not Found", { status: 404 });
      }

      throw error;
    }
  }
  /**
   * Gets the mime type based on the extension given
   * @param {string} extension
   * @returns {string | null} mime definition found
   */
  static getMimeType(extension) {
    if (extension.endsWith("ico")) {
      return "image/x-icon";
    }

    if (extension.endsWith("css")) {
      return "text/css";
    }

    if (extension.endsWith("html")) {
      return "text/html";
    }

    if (extension.endsWith("js")) {
      return "application/javascript";
    }

    if (extension.endsWith("png")) {
      return "image/png";
    }

    if (extension.endsWith("svg")) {
      return "image/svg+xml";
    }

    if (extension.endsWith("pdf")) {
      return "application/pdf";
    }

    if (extension.endsWith("webmanifest")) {
      return "application/manifest+json";
    }

    return null;
  }
  /**
   * If we can't figure out the file we will add the defaultDocument to the url (eg / will get /index.html, or /bla.bal will get /bla.bal/index.html)
   * @param {Request} request request from the user that needs to be checked
   * @param {string} defaultDocument /index.html for example
   * @returns {Request} request that can be looked up in key value store or cache
   */
  mapRequestToAsset(request, defaultDocument) {
    const parsedUrl = new URL(request.url);
    let pathname = parsedUrl.pathname;

    if (pathname.endsWith("/")) {
      pathname = pathname.concat(defaultDocument);
    }

    if (!AssetManager.getMimeType(pathname)) {
      pathname = pathname.concat("/" + defaultDocument);
    }

    parsedUrl.pathname = pathname;
    return new Request(parsedUrl.toString(), request);
  }

  /**
   * Gets a response by going to the KeyValue store OR cache by using the Request
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>} Response to give back to the user
   */
  async getAssetFromKV(request, env) {
    if (typeof env.__STATIC_CONTENT === "undefined") {
      throw new InternalError(`There is no KV namespace bound to the script`);
    }

    const rawPathKey = new URL(request.url).pathname.replace(/^\/+/, ""); // strip any preceding /'s
    let pathIsEncoded = false;
    let requestKey;

    if (this.manifest[rawPathKey]) {
      requestKey = request;
    } else if (this.manifest[decodeURIComponent(rawPathKey)]) {
      pathIsEncoded = true;
      requestKey = request;
    } else {
      const mappedRequest = this.mapRequestToAsset(
        request,
        this.options.defaultDocument
      );
      const mappedRawPathKey = new URL(mappedRequest.url).pathname.replace(
        /^\/+/,
        ""
      );

      if (this.manifest[decodeURIComponent(mappedRawPathKey)]) {
        pathIsEncoded = true;
        requestKey = mappedRequest;
      } else {
        // use default mapRequestToAsset
        requestKey = this.mapRequestToAsset(
          request,
          this.options.defaultDocument
        );
      }
    }

    const supportedMethods = ["GET", "HEAD"];

    if (!supportedMethods.includes(requestKey.method)) {
      throw new MethodNotAllowedError(
        `${requestKey.method} is not a valid request method`
      );
    }

    const parsedUrl = new URL(requestKey.url);
    const pathname = pathIsEncoded
      ? decodeURIComponent(parsedUrl.pathname)
      : parsedUrl.pathname; // decode percentage encoded path only when necessary

    // pathKey is the file path to look up in the manifest
    let pathKey = pathname.replace(/^\/+/, ""); // remove prepended /

    let mimeType =
      AssetManager.getMimeType(pathKey) || this.options.defaultMimeType;

    if (mimeType.startsWith("text") || mimeType === "application/javascript") {
      mimeType += "; charset=utf-8";
    }

    // default to false, we only want to set it true if we have it in our asset list, not for dynamic stuff
    let shouldEdgeCache = false;

    // check manifest for map from file path to hash
    if (typeof this.manifest !== "undefined" && this.manifest[pathKey]) {
      pathKey = this.manifest[pathKey];
      // if path key is in asset manifest, we can assume it contains a content hash and can be cached
      shouldEdgeCache = true;
    }

    // no edge caching on head request
    if (request.method == "HEAD") {
      shouldEdgeCache = false;
    }

    let cacheKey = new Request(`${parsedUrl.origin}/${pathKey}`, request);
    // always null for items that aren't cached, but maybe null for cacheable items.

    var response = shouldEdgeCache
      ? await this.getResponseFromCache(cacheKey)
      : null;

    if (!response) {
      const body = await env.__STATIC_CONTENT.get(pathKey, "arrayBuffer");

      if (body === null) {
        throw new NotFoundError(
          `Could not find ${pathKey} in your content namespace`
        );
      }

      response = new Response(body);
      response.headers.set("Accept-Ranges", "bytes");
      response.headers.set("Content-Length", body.byteLength.toString());

      if (shouldEdgeCache) {
        response = await this.setCache(request, response, pathKey, 31536000);
      }
    }

    response.headers.set("Content-Type", mimeType);

    return response;
  }
  /**
   *
   * @param {Request} request
   * @param {Response} response
   * @param {string} eTag
   * @param {number} cacheTime
   * @returns
   */
  async setCache(request, response, eTag, cacheTime) {
    // set etag before cache insertion
    if (!response.headers.has("ETag")) {
      response.headers.set("ETag", AssetManager.getEntityTag(eTag, "strong"));
    }

    // determine Cloudflare cache behavior
    response.headers.delete("Cache-Control");
    response.headers.set("Cache-Control", `public, max-age=${cacheTime}`);
    //@ts-ignore type default is not defined but it is right
    await caches.default.put(request, response.clone());
    response.headers.set("CF-Cache-Status", "MISS");

    if (response.status === 304) {
      let etag = AssetManager.getEntityTag(
        response.headers.get("ETag"),
        "strong"
      );
      let ifNoneMatch = request.headers.get("If-None-Match");
      let proxyCacheStatus = response.headers.get("CF-Cache-Status");

      if (etag) {
        if (
          ifNoneMatch &&
          ifNoneMatch === etag &&
          proxyCacheStatus === "MISS"
        ) {
          response.headers.set("CF-Cache-Status", "EXPIRED");
        } else {
          response.headers.set("CF-Cache-Status", "REVALIDATED");
        }

        response.headers.set("ETag", AssetManager.getEntityTag(etag, "weak"));
      }
    }

    return response;
  }
  /**
   *
   * @param {RequestInfo} cacheKey
   * @returns {Promise<Response | null>}
   */
  async getResponseFromCache(cacheKey) {
    // check the cache
    /**
     * @type {Response | null}
     */
    // @ts-ignore
    let response = await caches.default.match(cacheKey);
    if (response) {
      if (response.status > 300 && response.status < 400) {
        if (response.body && "cancel" in Object.getPrototypeOf(response.body)) {
          // Body exists and environment supports readable streams
          response.body.cancel();
        }

        response = new Response(null, response);
      } else {
        let opts = {
          headers: new Headers(response.headers),
          status: 0,
          statusText: "",
        };

        opts.headers.set("CF-Cache-Status", "HIT");

        if (response.status) {
          opts.status = response.status;
          opts.statusText = response.statusText;
        } else if (opts.headers.has("Content-Range")) {
          opts.status = 206;
          opts.statusText = "Partial Content";
        } else {
          opts.status = 200;
          opts.statusText = "OK";
        }

        response = new Response(response.body, opts);
      }
    }

    return response;
  }

  /**
   * Formats the etag depending on the response context.
   * If the entityId is invalid, returns an empty string (instead of null) to prevent
   * the potentially disastrous scenario where the value of the Etag resp  header is "null"
   * @param {string|null} entityId
   * @param {string} validatorType
   * @returns {string} the etag to be used
   **/
  static getEntityTag(entityId, validatorType) {
    if (!entityId) {
      return "";
    }

    switch (validatorType) {
      // it has to be sematic okay but not byte for byte
      case "weak":
        if (!entityId.startsWith("W/")) {
          return `W/${entityId}`;
        }

        return entityId;
      // has to be exactly right, most times it is fine
      case "strong":
        if (entityId.startsWith(`W/"`)) {
          entityId = entityId.replace("W/", "");
        }

        if (!entityId.endsWith(`"`)) {
          entityId = `"${entityId}"`;
        }

        return entityId;
      default:
        return "";
    }
  }
}
