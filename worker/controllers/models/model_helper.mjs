export class ModelHelper {
  /**
   * @param {string | null} json
   */
  static CreateResponseFromJSON(json) {
    if (json === null) {
      return new Response("No result was found ", {
        status: 404,
      });
    }
    var body = JSON.stringify(json);
    var response = new Response(body);
    response.headers.set("Content-Type", "application/json;charset=UTF-8");
    response.headers.set("Accept-Ranges", "bytes");
    response.headers.set("Content-Length", body.length.toString());
    // 10 sec, plenty for double hits but not too long that you get caching issues
    response.headers.set("Cache-Control", `private, max-age=10`);
    return response;
  }
}
