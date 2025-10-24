import { encodeBase64Url } from "./encode.mjs";
export class AuthManager {
  /**
   * @param {string} jwt
   * @returns {jwt} - jwtToken
   */
  static decodeJWT(jwt) {
    return JSON.parse(AuthManager.jwtToJsonString(jwt));
  }
  /**
   * @param {string} jwt
   * @returns {string} - decoded json
   */
  static jwtToJsonString(jwt) {
    const base64Url = jwt.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    return decodeURIComponent(
      atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
  }
  /**
   * @param {string} jwt
   * @returns {googleJwt} - jwtToken
   */
  static decodeGoogleJWT(jwt) {
    return JSON.parse(AuthManager.jwtToJsonString(jwt));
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
