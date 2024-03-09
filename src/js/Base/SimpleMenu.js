import "./BurgerIcon.js";
import LogoSvg from "../SVG/Logo.js";
import AuthManager from "../API/AuthManager.js";
import "./Custom/CustomButton.js";

import {
  currentRoutes,
  filterNonEmptyName,
  route,
} from "../Service/RouteHelper.js";
import GoogleAuthentication from "../API/GoogleAuthentication.js";
import RouteManager from "../API/RouteManger.js";
import { SuperElement, html } from "../Base/SuperElement.js";

export default class SimpleMenu extends SuperElement {
  constructor() {
    super();
    this.routeManager = new RouteManager();
    this.collapse = false;
    this.authManager = new AuthManager();
    this.googleAuth = new GoogleAuthentication();
    /**
     * @type {string[]}
     */
    this.menu = [];
    /**
     * @type {string[]}
     */
    this.breadCrumbs = [];
    /**
     * @type {Route[]}
     */
    this.allRoutes = [];
  }
  async connectedCallback() {
    this.loading = true;
    this.requestUpdate();
    this.allRoutes = await this.routeManager.getRoutes();
    super.connectedCallback();
    await this.buildMenu();
    // @ts-ignore its okay custom event expected
    window.addEventListener(
      "new-routes",
      async (/** @type {CustomEvent} */ e) => {
        this.allRoutes = e.detail.routes;
        await this.buildMenu();
      }
    );
    // when we know we are going to get new routes, lets trigger this
    window.addEventListener("getting-new-routes", async () => {
      this.loading = true;
      this.requestUpdate();
    });
    window.addEventListener("route", async () => {
      await this.buildMenu();
    });
  }

  async buildMenu() {
    this.loading = true;
    this.requestUpdate();
    this.menu = [];
    this.breadCrumbs = [];

    this.breadCrumbs.push(this.getBreadcrumbTemplate("/home", "Home"));

    let routes = this.allRoutes;
    routes = filterNonEmptyName(routes);
    routes.map(route => {
      this.menu.push(this.getMenuItems(route));
    });
    this.loading = false;
    this.requestUpdate();
  }
  /**
   * @param {string} link - link to the place to route to
   * @param {string} name - name to display
   */
  getBreadcrumbTemplate(link, name) {
    return html`<span>
      <span
        id="Navbar_Breadcrumbs_${name.replace(/ /g, "_")}"
        class="cursor-pointer text-sm font-medium"
        @click=${(/** @type {Event} */ e) => this.route(e, link, name)}
      >
        ${name}
      </span>
    </span>`;
  }
  /**
   * @param {Route} route
   * @returns {html}
   */
  getSubmenuItem(route) {
    let active = currentRoutes([route]).length === 1;
    if (active)
      this.breadCrumbs.push(
        this.getBreadcrumbTemplate(route.link ?? "", route.name ?? "")
      );
    let submenu;
    if (route.routes != null)
      submenu = route.routes.map(r => this.getSubmenuItem(r));
    if (route.link == null) return;
    return html`<a
        class="group bg-white text-blue-500"
        @click=${(/** @type {Event} */ e) => {
          e.preventDefault();
          if (route.link) this.route(e, route.link, route.name ?? "");
        }}
        href="${route.link}"
        ><div
          id="Navbar_${route?.name?.replace(/ /g, "_")}"
          class="${active
            ? "font-bold underline"
            : "font-medium"} cursor-pointer rounded-sm bg-white p-2  hover_bg-blue-200"
        >
          ${route.name}
        </div>
      </a>
      ${submenu ? html`<div class="pl-4">${submenu}</div>` : ""}`;
  }

  /**
   * @param {Route} route
   */
  getMenuItems(route) {
    let active = currentRoutes([route]).length === 1;
    //check that within this route or sub routes 1 is active
    //home is already done by default
    if (active && route.name !== "Home")
      this.breadCrumbs.push(
        this.getBreadcrumbTemplate(route.link ?? "", route.name ?? "")
      );
    let submenu;
    if (route.routes != null) {
      var items = route.routes
        .map(r => this.getSubmenuItem(r))
        .filter(x => x != null); // remove nulls or undefined
      if (items.length > 0)
        submenu = html`
          <div
            class="bg-white pl-8 group-hover_block md_absolute md_hidden md_rounded md_border md_pl-0"
          >
            ${items.map(item => html`<div>${item}</div>`)}
          </div>
        `;
    } else {
      if (route.link === null) return;
    }

    return html`<a
      class="group bg-white text-blue-700"
      @click=${(/** @type {Event} */ e) => {
        e.preventDefault();
        if (route.link) this.route(e, route.link, route.name ?? "");
      }}
      href="${route.link ?? ""}"
      ><div
        id="Navbar_${route?.name?.replace(/ /g, "_")}"
        class="${active
          ? "font-bold underline"
          : "font-medium"} cursor-pointer rounded bg-white p-3 hover_bg-blue-200 md_p-4 lg_mt-0  lg_inline-block"
      >
        ${route.name}
      </div>
      ${submenu}
    </a>`;
  }
  /**
   * @param {string} href
   * @param {Event} e
   * @param {string} title
   */
  route(e, href, title) {
    e.preventDefault();
    this.collapse = false;
    document.title = title;
    route(href);
  }
  login() {
    this.googleAuth.login();
  }
  burgerClicked() {
    this.collapse = !this.collapse;
    this.requestUpdate("collapse", !this.collapse);
  }
  render() {
    return html`
      <!--NAV-->
      <nav
        class="relative mx-auto flex flex-wrap items-center justify-between bg-white font-barlow shadow-xl print_hidden"
      >
        <div
          id="Navbar_LogoMM"
          @click=${(/** @type {Event} */ e) => this.route(e, "/", "Home")}
          class="mr-12 flex w-8 flex-shrink-0 items-center p-2"
        >
          <a href="/">
            <div class="w-8">${LogoSvg()}</div>
          </a>
        </div>

        <div class="block lg_hidden">
          <burger-icon
            @click=${() => this.burgerClicked()}
            .open=${this.collapse}
          ></burger-icon>
        </div>
        <div
          class="${this.collapse
            ? ""
            : "hidden"} block w-full flex-grow lg_flex lg_w-auto lg_items-center"
        >
          ${this.loading ? this.loadingTemplate() : this.menu}
          <div class="text-sm lg_flex-grow"></div>
          <div class="flex min-w-1-4 items-center bg-gray-100 p-6">
            <div class="flex-grow pr-4">
              <div
                class="${this.authManager.getLoginName()
                  ? ""
                  : "hidden"} text-xs"
              >
                Logged in as:
              </div>
              <div class="font-medium" id="Navbar_Gebruiker">
                ${this.authManager.getLoginName()}
              </div>
            </div>
            ${this.authManager.isLoggedIn()
              ? html` <custom-button
                  id="Navbar_Logout"
                  @click=${() => this.authManager.logout()}
                  textOfButton="Logout"
                ></custom-button>`
              : html`<custom-button
                  id="Navbar_Login"
                  @click=${() => this.login()}
                  textOfButton="Login"
                ></custom-button>`}
          </div>
        </div>
      </nav>
      <div
        class="mb-4 bg-gray-100 p-3 pl-8 font-barlow print_hidden"
        id="Navbar_Breadcrumbs"
      >
        ${this.breadCrumbs.map(
          (b, i) => html`${b}${i !== this.breadCrumbs.length - 1 ? "/" : ""}`
        )}
      </div>
    `;
  }
  loadingTemplate() {
    var loadingMenuItem = html` <div class="animate-pulse">
      <div class="cursor-pointer rounded p-4 lg_mt-0 lg_inline-block">
        <div class="h-4 w-24 bg-gray-300"></div>
      </div>
    </div>`;
    let template;
    for (let index = 0; index < 5; index++) {
      template = html`${template}${loadingMenuItem}`;
    }
    return template;
  }
}

customElements.define("simple-menu", SimpleMenu);
