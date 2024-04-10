import { GoogleClientId } from "../config.js";
import AuthManager from "./AuthManager.js";
import ApiBase from "./ApiBase.js";

export default class GoogleAuthentication extends ApiBase {
  constructor() {
    super();
    this.state = "123456";
    this.authManager = new AuthManager();
  }
  static getUrl() {
    let fullUrl = new URL(location.href);
    let url = `https://${fullUrl.hostname}`;
    console.log(fullUrl);
    if (fullUrl.port != "443") {
      url += ":" + fullUrl.port;
    }
    return url;
  }
  /**
   * @returns {Promise<boolean>}
   */
  async checkToken() {
    let params = new URLSearchParams(document.location.search.substring(1));
    if (params.get("code") && params.get("state") === this.state) {
      // found in url, lets find them
      const token = await this.PostWithHeaders(
        `/googletoken/token?grant_type=authorization_code` +
          `&redirect_uri=${GoogleAuthentication.getUrl()}/google-signin` +
          `&code=${params.get("code")}`,
        {},
        {}
      );
      if (token.error) {
        console.error(token.error);
        return false;
      }
      // put the token in localstorage
      await this.authManager.processToken(token);
      // make sure that the user stays logged in
      this.authManager.setupRefresh();
      return true;
    }
    return false;
  }

  /**
   * Triggers a login
   */
  async login() {
    const url =
      `https://accounts.google.com/o/oauth2/v2/auth?` +
      `response_type=code` +
      `&client_id=${GoogleClientId}` +
      `&scope=openid%20profile%20email` +
      `&state=${this.state}` +
      `&redirect_uri=${GoogleAuthentication.getUrl()}/google-signin`;
    this.authManager.setRedirectUrl(window.location.href);
    window.location.href = url;
  }
}
