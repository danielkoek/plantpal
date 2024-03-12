/**
 * This is the base Class for all Api call's, centralized the error handling

 */

import { showError } from "../Service/NotificationService.js";
import ApiBase from "./ApiBase.js";
import AuthManager from "./AuthManager.js";
export default class AuthenticatedApiBase extends ApiBase {
  constructor() {
    super();
    this.authManager = new AuthManager();
  }

  /**
   * @protected
   * Use this if you know the api call is going to have impact on their claims
   */
  async updateClaims() {
    return await this.authManager.refreshToken();
  }
  /**
   * @private
   * @return {HeadersInit | null} auth header
   */
  getAuthHeader() {
    if (this.authManager.isLoggedIn()) {
      return {
        Authorization: `Bearer ${this.authManager.getAccessToken()}`,
      };
    }
    showError("Voor deze actie dient u eerst in te loggen");
    return null;
  }
  /**
   * @protected
   * @param {string} url
   */
  async Get(url) {
    const header = this.getAuthHeader();
    if (header != null) return await super.GetWithHeaders(url, header);
  }

  /**
   * @param {string} url
   * @param {Object} json
   * @returns {Promise<any>}
   */
  async Post(url, json) {
    const header = this.getAuthHeader();
    if (header != null) return await super.PostWithHeaders(url, json, header);
  }

  /**
   * @protected
   * @param {string} url
   * @param {BodyInit} form
   */
  async PostForm(url, form) {
    const header = this.getAuthHeader();
    if (header != null)
      return await super.PostFormWithHeaders(url, form, header);
  }
  /**
   * @protected
   * @param {string} url
   * @param {string | Blob} file
   */
  async PostFile(url, file) {
    const header = this.getAuthHeader();
    if (header != null)
      return await super.PostFileWithHeaders(url, file, header);
  }
  /**
   * @async
   * @param {string} url
   * @param {string} type - for example 'application/pdf'
   * @returns {Promise<Blob | null>} Blob result
   */
  async GetFile(url, type) {
    const header = this.getAuthHeader();
    if (header != null) return await super.GetFile(url, type, header);
    return null;
  }
}
