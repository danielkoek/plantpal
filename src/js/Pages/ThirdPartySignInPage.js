import "../Base/Custom/CustomButton.js";
import "../Base/BaseComponent.js";
import AuthManager from "../API/AuthManager.js";
import GoogleAuthentication from "../API/GoogleAuthentication.js";
import { route } from "../Service/RouteHelper.js";
import Loading from "../Base/Loading.js";
import { SuperElement, html } from "../Base/SuperElement.js";
export default class ThirdPartySignInPage extends SuperElement {
  static getTagName = "third-party-sign-in-page";
  constructor() {
    super();
    this.loading = true;
    this.error = false;
    this.authManager = new AuthManager();
    this.googleAuth = new GoogleAuthentication();
  }
  async login() {
    let redirect = "/home";

    try {
      if (window.location.pathname === "/google-signin")
        await this.googleAuth.checkToken();
    } catch (e) {
      this.error = true;
    }
    if (this.authManager.isLoggedIn() && this.authManager.getRedirectUrl())
      redirect = this.authManager.getRedirectUrl() ?? "/home";
    redirect = /^\/google-signin|$/.test(redirect) ? "/home" : redirect;

    this.loading = false;
    this.requestUpdate();
    route(redirect);
  }
  render() {
    this.login();
    return this.loading
      ? html`
          <base-component header="Signing you in">
            ${Loading()}
          </base-component>
        `
      : html` <base-component header="Logged in">
          ${this.error
            ? "Something went wrong trying to sign you in"
            : "Redirecting..."}
        </base-component>`;
  }
}

customElements.define(ThirdPartySignInPage.getTagName, ThirdPartySignInPage);
