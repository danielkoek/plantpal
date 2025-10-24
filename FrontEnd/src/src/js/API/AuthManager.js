import {
  getLocalStorage,
  setLocalStorage,
  removeLocalStorage,
} from "../Service/StorageManager.js";
import AuthenticatedApiBase from "./AuthenticatedApiBase.js";
import { route } from "../Service/RouteHelper.js";
import RouteApi from "./RouteApi.js";
export default class AuthManager {
  static get loginKey() {
    return "credentials";
  }
  /**
   * @param {AccessToken} token
   */

  async processToken(token) {
    this.setAccessToken(token.access_token);
    setTimeout(async () => {
      window.dispatchEvent(new CustomEvent("getting-new-routes"));
      let routeApi = new RouteApi();
      await routeApi.GetRoutes();
    }, 500); // 200ms, update the last login and get new routes
  }
  /**
   * this can be called whenever you want to get a new token,
   * for example when the users profile might change or the registration is finished
   */
  async refreshToken() {
    const apiBase = new AuthenticatedApiBase();
    /** @type {AccessToken} */
    const token = await apiBase.Post(`/authentication/refresh`, {});
    // if we can't get a new token, we should just let the user log in again.
    token ? await this.processToken(token) : this.logout();
  }

  setupRefresh() {
    let timeoutId = setTimeout(async () => {
      let details = this.getLoginDetails();
      if (details == null || details.Expires == null) return;
      let difference = details.Expires - new Date().getTime() / 1000;
      let mins = Math.floor(difference / 60);
      // less then 5 min left so lets refresh
      if (mins <= 5) await this.refreshToken();
      // if the login details are cleared, then remove the timeout
      this.getLoginDetails() == null
        ? clearTimeout(timeoutId)
        : this.setupRefresh();
    }, 60 * 1000); // check every minute
  }
  /**
   * Remove from storage and own value
   */
  logout() {
    this.removeLoginRelatedStorages();
    // user has to go back home
    let routeApi = new RouteApi();
    routeApi.GetRoutes().then(() => route("/home"));
  }
  removeLoginRelatedStorages() {
    removeLocalStorage(AuthManager.loginKey);
  }
  /**
   *@param {string} jwt
   *@returns {jwt} - jwtToken
   */
  decodeJWT(jwt) {
    var base64Url = jwt.split(".")[1];
    var base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    var jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split("")
        .map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        })
        .join("")
    );
    return JSON.parse(jsonPayload);
  }
  /**
   * @param {string} url
   */
  setRedirectUrl(url) {
    let loginDetails = this.getLoginDetails();
    if (loginDetails == null) loginDetails = {};
    loginDetails.RedirectUrl = url;
    setLocalStorage(AuthManager.loginKey, loginDetails);
  }
  /**
   * @param {string} codeVerifier
   */
  setCodeVerifier(codeVerifier) {
    let loginDetails = this.getLoginDetails();
    if (loginDetails == null) loginDetails = {};
    loginDetails.CodeVerifier = codeVerifier;
    setLocalStorage(AuthManager.loginKey, loginDetails);
  }

  /**
   * also sets the last login date
   * @param {string} access_token
   */
  setAccessToken(access_token) {
    const jwt = this.decodeJWT(access_token);
    // sometimes it comes back as a string, but it has to be an array
    const roles = Array.isArray(
      // @ts-ignore
      jwt["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]
    )
      ? // @ts-ignore
        jwt["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]
      : // @ts-ignore
        [jwt["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]];
    const loginDetails = {
      AccessToken: access_token,
      Expires: jwt.exp,
      LoginName: jwt.LoginName,
      Roles: roles,
      RedirectUrl: this.getLoginDetails()?.RedirectUrl,
      CodeVerifier: null,
    };
    setLocalStorage(AuthManager.loginKey, loginDetails);
  }
  /**
   * also sets the last login date\
   * @private
   * @return {LoginDetails | null} access_token
   */
  getLoginDetails() {
    return getLocalStorage(AuthManager.loginKey);
  }
  /**
   * Roles the user is associated with
   * @return {Array<string> | null} roles
   */
  getRoles() {
    return this.getLoginDetails()?.Roles ?? null;
  }
  /**
   * Login name of the user
   * @return {string | null} Login name
   */
  getLoginName() {
    return this.getLoginDetails()?.LoginName ?? null;
  }
  /**
   * The url where the user will end up at after login
   * @return {string| null} redirect url
   */
  getRedirectUrl() {
    return this.getLoginDetails()?.RedirectUrl ?? null;
  }
  /**
   * the code used to verify login was not xxs
   * @return {string | null} code verifier
   */
  getCodeVerifier() {
    return this.getLoginDetails()?.CodeVerifier ?? null;
  }
  /**
   * The token used to authenticate
   * @return {string| null} access_token
   */
  getAccessToken() {
    return this.getLoginDetails()?.AccessToken ?? null;
  }
  /**
   * When the user will expire
   * @return {number| null} expire date
   */
  getExpireDate() {
    return this.getLoginDetails()?.Expires ?? null;
  }
  /**
   * Returns if the user is logged in or not, automatically logs user out if not.
   * @return {boolean} user is logged in or not
   */
  isLoggedIn() {
    if (this.getAccessToken() == null) return false;
    const expired = this.getExpireDate();
    if (expired == null) return false;
    if (expired > Date.now() / 1000) return true;
    console.error(`User will be signed out since expires is:${expired}`);
    this.logout();
    return false;
  }
}
