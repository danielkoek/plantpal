// import {
//   MethodNotAllowedError,
//   InternalError,
//   NotFoundError,
// } from "./error.mjs";

export class AssetManager {
  constructor() {
    // /**
    //  * @type {Options}
    //  * @public
    //  */
    // this.options = {
    //   defaultDocument: "index.html",
    // };
  }
  /**
   * Very basic list of items, that we know no API will request,
   * we might be able to supply more, but this COULD be done by api so we will say no
   * knowing that it will come back to us as the last handle
   * @param {URL} url url to check
   * @returns {boolean} It does need to be proxied
   */
  static test(url) {
    return (
      url.pathname.endsWith("html") ||
      url.pathname.endsWith("css") ||
      url.pathname.endsWith("js") ||
      url.pathname.endsWith("ico") ||
      url.pathname.endsWith("png") ||
      url.pathname.endsWith("svg") ||
      url.pathname.endsWith("webmanifest") ||
      url.pathname.endsWith("txt")
    );
  }
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>} - Response object
   */
  async handle(request, env) {
    return env.ASSETS.fetch(request);
  }
}
