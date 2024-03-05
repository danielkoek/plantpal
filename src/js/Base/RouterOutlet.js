import { LitElement } from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
import {
  html,
  unsafeStatic,
} from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
import AuthManager from "../API/AuthManager.js";
import { currentRoutes } from "../Service/RouteHelper.js";
import RouteManager from "../API/RouteManger.js";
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
    this.routeManager = new RouteManager();
    this.authManager = new AuthManager();
    this.googleAuth = new GoogleAuthentication();
    this.showExpireWarning = false;
    this.loading = true;
    this.requestUpdate();
  }
  async connectedCallback() {
    super.connectedCallback();
    this.allRoutes = await this.routeManager.getRoutes();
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
    const routes = currentRoutes(this.allRoutes);
    if (routes.length > 1) console.warn("More then one route", routes);
    // page was not found
    if (routes.length === 0)
      return html` <base-component header="Error">
        <div class="p-8 text-center text-lg">
          Can't find the page: ${new URL(location.href).pathname}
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
