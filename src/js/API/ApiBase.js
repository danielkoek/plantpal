/**
 * This is the base Class for all Api call's, centralized the error handling

 */
import { BaseUrl } from "../config.js";
import {
  showError,
  showArrayOfErrors,
} from "../Service/NotificationService.js";
export default class ApiBase {
  /**
   * Constructor for setting up the api
   */
  constructor() {
    this.baseUrl = BaseUrl;
  }
  /**
   * Gets the full url used for sending or receiving data
   * @private
   * @param {string} url - The last part of the url you want to set
   */
  getFullUrl(url) {
    if (url.match("^https?://")) return url;
    let generatedUrl = this.baseUrl;
    if (url) generatedUrl += url;
    return generatedUrl;
  }
  /**
   * @async Get call
   * @protected
   * @param {string} url - The last part of the url you want to set
   * @returns {Promise<any>} Json result
   * @param {HeadersInit} extraHeaders
   */
  async GetWithHeaders(url, extraHeaders) {
    let headers = new Headers(extraHeaders);
    // error or not, it should always return json
    headers.append("Accept", "application/json; charset=utf-8");
    headers.append("Content-Type", "application/json");
    try {
      const response = await fetch(this.getFullUrl(url), {
        headers: headers,
      });
      if (response.ok) {
        return await response
          .clone()
          .json()
          .catch(() => response.text());
      } else {
        this.HandleApiErrors(response.clone());
      }
    } catch (e) {
      showError(`Network error!`);
      console.error(e);
    }
    return null;
  }
  /**
   * @async post call
   * @protected
   * @param {string} url - The last part of the url you want to set
   * @param {BodyInit} body - Json post you want to do
   * @returns {Promise<any>} Json result
   * @param {HeadersInit} extraHeaders
   */
  async PostFormWithHeaders(url, body, extraHeaders) {
    let headers = new Headers(extraHeaders);
    // error or not, it should accept form data
    headers.append("Content-Type", "application/x-www-form-urlencoded");
    try {
      const response = await fetch(this.getFullUrl(url), {
        method: "POST",
        headers: headers,
        body: body,
      });
      if (response.ok) {
        return await response
          .clone()
          .json()
          .catch(() => response.text());
      } else {
        this.HandleApiErrors(response.clone());
      }
    } catch (e) {
      showError(`Network error!`);
      console.error(e);
    }
    return null;
  }
  /**
   * @async post call
   * @protected
   * @param {string} url - The last part of the url you want to set
   * @param {object} json - Json post you want to do
   * @returns {Promise<any>} Json result
   * @param {HeadersInit} extraHeaders
   */
  async PostWithHeaders(url, json, extraHeaders) {
    let headers = new Headers(extraHeaders);
    // error or not, it should always return json
    headers.append("Accept", "application/json; charset=utf-8");
    headers.append("Content-Type", "application/json");
    try {
      const response = await fetch(this.getFullUrl(url), {
        method: "POST",
        headers: headers,
        body: JSON.stringify(json),
      });
      if (response.ok) {
        return await response
          .clone()
          .json()
          .catch(() => response.text());
      } else {
        this.HandleApiErrors(response.clone());
      }
    } catch (e) {
      showError(`Network error!`);
      console.error(e);
    }
    return null;
  }
  /**
   * @param {string} url
   * @protected
   * @returns {Promise<boolean>}
   */
  async FileExists(url) {
    try {
      const response = await fetch(this.getFullUrl(url), {
        method: "HEAD",
      });

      if (response.status === 200) {
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.warn(error);
      return false;
    }
  }
  /**
   * @async post call
   * @protected
   * @param {string} url - The last part of the url you want to set
   * @returns {Promise<any>} Json result
   * @param {string | Blob} file
   * @param {HeadersInit} extraHeaders
   */
  async PostFileWithHeaders(url, file, extraHeaders) {
    let headers = new Headers(extraHeaders);
    // error or not, it should always return json
    headers.append("Accept", "application/json; charset=utf-8");
    let formData = new FormData();

    formData.append("file", file);

    try {
      const response = await fetch(this.getFullUrl(url), {
        method: "POST",
        headers: headers,
        body: formData,
      });
      if (response.ok) {
        return await response
          .clone()
          .json()
          .catch(() => response.text());
      } else {
        this.HandleApiErrors(response.clone());
      }
    } catch (e) {
      console.error(e);
      showError(`Network error!`);
    }
    return null;
  }
  /**
   * @async post call
   *
   * @param {string} url - The last part of the url you want to set
   * @returns {Promise<Blob | null>} Blob result
   * @param {HeadersInit} extraHeaders
   * @param {string} type
   */
  async GetFile(url, type, extraHeaders) {
    let headers = new Headers(extraHeaders);
    try {
      const response = await fetch(this.getFullUrl(url), {
        headers: headers,
      });
      if (response.ok) {
        return await response
          .clone()
          .arrayBuffer()
          .then(x => new Blob([x], { type: type }));
      } else {
        this.HandleApiErrors(response.clone());
      }
    } catch (e) {
      console.error(e);
      showError(`Network error!`);
    }
    return null;
  }
  /**
   * @private
   * @param {Response} response
   */
  async HandleApiErrors(response) {
    try {
      //Check if there are details in detail property
      var json = await response.json();
      if (Object.prototype.hasOwnProperty.call(json, "errors")) {
        const detailsArray = Object.entries(json["errors"]).map(
          info => `${info[0]}: ${info[1]}`
        );
        showArrayOfErrors(detailsArray);
      }
      if (Object.prototype.hasOwnProperty.call(json, "detail")) {
        const detailsArray = json["detail"].split(",");
        const title = json["title"];
        showArrayOfErrors(detailsArray, title);
      }
    } catch (e) {
      console.warn(e);
      //No details show only status
      showError("API returned error code " + response.status);
    }
  }
}
