import { encodeBase64Url } from "./encode.mjs";
export class AuthManager {
  /**
   *@param {string} jwt

   *@returns {googleJwt|jwt} - jwtToken
   */
  static decodeJWT(jwt) {
    var base64Url = jwt.split(".")[1];
    var base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    var jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
    return JSON.parse(jsonPayload);
  }
  /**
   * @param {jwt|jwtHeader} part
   * @returns {string}
   */
  static encodeJwtPart = part =>
    encodeBase64Url(new TextEncoder().encode(JSON.stringify(part))).replace(
      /=/g,
      ""
    );

  /**

   * @param {ArrayBufferLike} buf
   * @returns {string}
   */
  static encodeSignaturePart = buf => encodeBase64Url(buf).replace(/=/g, "");
}
