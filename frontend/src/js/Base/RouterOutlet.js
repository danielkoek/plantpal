import AuthManager from "../API/AuthManager.js";
import { currentRoutes } from "../Service/RouteHelper.js";
import RouteManager from "../API/RouteManger.js";
import Loading from "./Loading.js";
import GoogleAuthentication from "../API/GoogleAuthentication.js";
import { SuperBaseHTMLElement } from "./SuperBaseHTMLElement.js";
import "./BaseComponent.js";

/**
 * RouteOutlet, used to display the main content blocks for the user
 * It also blocks users from pages that they can't see because they aren't logged in
 */
export default class RouterOutlet extends SuperBaseHTMLElement {
  static get properties() {
    return {
      loading: { type: Boolean, default: true },
      showExpireWarning: { type: Boolean, default: false },
    };
  }
  constructor() {
    super();
    this.routeManager = new RouteManager();
    this.authManager = new AuthManager();
    this.googleAuth = new GoogleAuthentication();
    this.showExpireWarning = false;
    this.loading = true;
  }
  async connectedCallback() {
    super.connectedCallback();
    this.allRoutes = await this.routeManager.getRoutes();
    await this.renderRoute();
    this.loading = false;
    // @ts-ignore its okay custom event expected
    window.addEventListener(
      "new-routes",
      async (/** @type {CustomEvent} */ e) => {
        this.loading = true;
        this.allRoutes = e.detail.routes;
        await this.renderRoute();
        this.loading = false;
      }
    );
    window.addEventListener("route", async () => {
      this.loading = true;
      await this.renderRoute();
      this.loading = false;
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
      this.template = `<${tag}></${tag}>`;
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
      return ` <base-component header="Error">
        <div class="p-8 text-lg text-center">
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
    return `
      <!--General Styling-->
      <div
        class="container pb-8 mx-auto font-barlow print:w-full print:max-w-full min-w-screen"
      >
        ${
          this.loading || this.template == null
            ? `<base-component class="min-h-screen">
              ${Loading()}
            </base-component>`
            : this.template
        }
      </div>
    `;
  }
}

customElements.define("router-outlet", RouterOutlet);
