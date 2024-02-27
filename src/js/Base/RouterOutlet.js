import { LitElement } from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
import {
  html,
  unsafeStatic,
} from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
import "./CustomButton.js";
import AuthManager from "../API/AuthManager.js";
import { currentRoutes } from "../Service/RouteHelper.js";
import RouteApi from "../API/RouteApi.js";
import "../Components/AlgemeneVoorwaarden.js";
import { getSessionData, setSessionData } from "../Service/StorageManager.js";

import Loading from "./Loading.js";
import GoogleAuthentication from "../API/GoogleAuthentication.js";

/**
 * RouteOutlet, used to display the main content blocks for the user
 * It also blocks users from pages that they can't see because they aren't logged in
 */
export default class RouterOutlet extends LitElement {
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }
  constructor() {
    super();
    this.routeApi = new RouteApi();
    this.profileService = new ProfileService();
    this.authManager = new AuthManager();
    this.rvoTokenService = new RvoTokenService();
    this.msAuth = new MicrosoftAuthentication();
    this.liAuth = new LinkedInAuthentication();
    this.googleAuth = new GoogleAuthentication();
    this.showExpireWarning = false;
    this.loading = true;
    this.requestUpdate();
  }
  async connectedCallback() {
    super.connectedCallback();
    this.allRoutes = await this.routeApi.GetRoutes(false);
    await this.renderRoute();
    this.loading = false;
    this.requestUpdate();
    window.addEventListener(
      "new-routes",
      async (/** @type {CustomEvent} */ e) => {
        this.loading = true;
        this.requestUpdate();
        this.allRoutes = e.detail.routes;
        await this.renderRoute();
        this.loading = false;
        this.requestUpdate();
      }
    );
    window.addEventListener("route", async () => {
      this.loading = true;
      this.requestUpdate();
      await this.renderRoute();
      this.loading = false;
      this.requestUpdate();
    });

    window.onpopstate = () => {
      window.dispatchEvent(new CustomEvent("route"));
    };
  }

  async renderRoute() {
    let route = await this.getRoute();
    if (route?.js) {
      // eg import HomePage
      var pageClass = (await import(route.js)).default;
      const tag = pageClass.getTagName;
      if (!tag) console.error("Could not find tag");
      /* eslint-disable lit/binding-positions */
      /* eslint-disable lit/no-invalid-html */
      this.template = html`   
        <${unsafeStatic(tag)} >    
        </${unsafeStatic(tag)}>`;
    } else this.template = route;
  }
  /**
   * @returns {Promise<Route|any>} Routes - all the routes, that you want to show in the menu
   */
  async getRoute() {
    // if the user has info
    if (this.authManager.isLoggedIn()) {
      if (this.authManager.getBedrijfStatus() === BedrijfStatus.Afgekeurd)
        return html`<!-- restricted page-->
          <base-component header="Geen toegang">
            <div class="p-8 text-center text-lg">
              U bent afgekeurd en mag deze pagina niet bekijken.
            </div>
            <div class="p-8 text-center text-lg">
              Denkt u dat dit niet correct is, neem dan contact op met de
              helpdesk (088 56 226 90)
            </div>
          </base-component>`;
      // and has not signed the AV
      if (this.authManager.getHasSignedLatestAlgemeneVoorwaarden() === false)
        return html` <!-- restricted page-->
          <base-component header="Geen toegang">
            <div class="p-8 text-center text-lg">
              U dient eerst de algemene voorwaarden te accepteren.
            </div>
          </base-component>`;
    }

    const routes = currentRoutes(this.allRoutes);
    if (routes.length > 1) console.warn("More then one route", routes);
    // page was not found
    if (routes.length === 0)
      return html` <base-component header="Fout"
        ><div class="p-8 text-center text-lg">
          Opgegeven pagina kon niet worden gevonden
        </div>
      </base-component>`;

    // if all is good sent the first route
    return routes[0];
  }

  /**
   * Standard render, simple container to make it a nice size
   */
  render() {
    return html`
      <!--General Styling-->
      <div
        class="min-w-screen container mx-auto pb-8 font-barlow print_w-full print_max-w-full"
      >
        <!-- Checking if the user is logged in or not-->
        ${this.authManager.isLoggedIn()
          ? html`<algemene-voorwaarden
              id="algemenevoorwaarden"
            ></algemene-voorwaarden>`
          : null}
        ${this.loading || this.template == null
          ? html`<base-component class="min-h-screen">
              ${Loading()}
            </base-component>`
          : this.template}
      </div>
    `;
  }
}

customElements.define("router-outlet", RouterOutlet);
