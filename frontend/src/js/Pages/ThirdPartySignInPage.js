import "../Base/Custom/CustomButton.js";
import "../Base/BaseComponent.js";
import AuthManager from "../API/AuthManager.js";
import GoogleAuthentication from "../API/GoogleAuthentication.js";
import { route } from "../Service/RouteHelper.js";
import Loading from "../Base/Loading.js";
import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
export default class ThirdPartySignInPage extends SuperBaseHTMLElement {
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
    } catch {
      this.error = true;
    }
    if (this.authManager.isLoggedIn() && this.authManager.getRedirectUrl())
      redirect = this.authManager.getRedirectUrl() ?? "/home";
    redirect = /^\/google-signin|$/.test(redirect) ? "/home" : redirect;

    this.loading = false;
    route(redirect);
  }
  render() {
    this.login();
    return this.loading
      ? `
          <base-component header="Signing you in">
            ${Loading()}
          </base-component>
        `
      : `<base-component header="Logged in">
          ${
            this.error
              ? "Something went wrong trying to sign you in"
              : "Redirecting..."
          }
        </base-component>`;
  }
}

customElements.define(ThirdPartySignInPage.getTagName, ThirdPartySignInPage);
