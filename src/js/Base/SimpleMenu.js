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
     * @type {{link:string, text:string}[]}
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
    let routes = this.allRoutes;
    routes = filterNonEmptyName(routes);
    routes.map(route => {
      this.menu.push(this.getMenuItems(route));
    });
    this.loading = false;
    this.requestUpdate();
  }

  /**
   * @param {Route} route
   */
  getMenuItems(route) {
    let active = currentRoutes([route]).length === 1;
    //check that within this route or sub routes 1 is active
    //home is already done by default
    if (active && route.name !== "Home")
      this.breadCrumbs.push({ link: route.link ?? "", text: route.name ?? "" });

    /**
     * @type {html}
     */
    let submenuItems = [];
    // build the submenu
    if (route.routes != null) {
      submenuItems = route.routes
        .map(r => this.getSubmenuItem(r))
        .filter(x => x != null); // remove nulls or undefined
    } else {
      // no menu item if there is no sub menu items and link is empty
      if (route.link === null) return;
    }

    return html`<a
      class="group bg-white text-blue-500"
      @click=${(/** @type {Event} */ e) => {
        e.preventDefault();
        if (route.link) this.route(e, route.link, route.name ?? "");
      }}
      href="${route.link ?? ""}"
      ><div
        id="Navbar_${route?.name?.replace(/ /g, "_")}"
        class="${active
          ? "border-indigo-500"
          : "border-transparent"} cursor-pointer border-b-2 bg-white px-3 py-2 hover_text-blue-700 group-hover_border-gray-500"
      >
        ${route.name}
      </div>
      ${submenuItems.length > 0
        ? html`
            <div
              class="z-10 bg-white pl-8 group-hover_block md_absolute md_hidden"
            >
              ${submenuItems.map((/** @type {html} */ item) => item)}
            </div>
          `
        : ``}
    </a>`;
  }
  /**
   * @param {Route} route
   * @returns {html}
   */
  getSubmenuItem(route) {
    let active = currentRoutes([route]).length === 1;
    if (active)
      this.breadCrumbs.push({ link: route.link ?? "", text: route.name ?? "" });
    let submenu;
    if (route.routes != null)
      submenu = route.routes.map(r => this.getSubmenuItem(r));
    //if (route.link == null) return;
    return html`<a
        class="bg-white text-blue-500 hover_bg-blue-200"
        @click=${(/** @type {Event} */ e) => {
          e.preventDefault();
          if (route.link) this.route(e, route.link, route.name ?? "");
        }}
        href="${route.link ?? "#"}"
        ><div
          id="Navbar_${route?.name?.replace(/ /g, "_")}"
          class="${active
            ? "border-indigo-500"
            : "border-transparent"} cursor-pointer rounded-sm border-b-2 bg-white px-3 py-2 hover_border-gray-500 hover_text-blue-700"
        >
          ${route.name}
        </div>
      </a>
      ${submenu ? html`<div class="pl-4">${submenu}</div>` : ""}`;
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
        class="relative flex flex-wrap items-center justify-between mx-auto bg-white shadow font-barlow print_hidden"
      >
        <div
          id="Navbar_Logo"
          @click=${(/** @type {Event} */ e) => this.route(e, "/", "Home")}
          class="flex items-center flex-shrink-0 w-8 p-2 mr-12"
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
          class="${
            this.collapse ? "" : "hidden"
          } block w-full flex-grow space-x-4 lg_flex lg_w-auto lg_items-center"
        >
          ${this.loading ? this.loadingTemplate() : this.menu}
          <div class="text-sm lg_flex-grow"></div>
          <div class="flex items-center p-2 px-6 bg-gray-100 min-w-1-4">
            <div class="flex-grow pr-4">
              <div
                class="${
                  this.authManager.getLoginName() ? "" : "hidden"
                } text-xs"
              >
                Logged in as:
              </div>
              <div class="font-medium" id="Navbar_Gebruiker">
                ${this.authManager.getLoginName()}
              </div>
            </div>
            <div>
              ${
                this.authManager.isLoggedIn()
                  ? html` <custom-button
                      id="Navbar_Logout"
                      @click=${() => this.authManager.logout()}
                      textOfButton="Logout"
                    ></custom-button>`
                  : html`<custom-button
                      id="Navbar_Login"
                      @click=${() => this.login()}
                      textOfButton="Login"
                    ></custom-button>`
              }
            </div>
          </div>
        </div>
      </nav>
      <nav class="flex bg-white shadow" aria-label="Breadcrumb">
        <ol role="list" class="flex px-6 space-x-4">
          <li class="flex">
            <div class="flex items-center">
              <a href="/home" class="p-2 text-gray-400 hover_text-gray-500">
                <svg
                  class="size-5 shrink-0"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                  data-slot="icon"
                >
                  <path
                    fill-rule="evenodd"
                    d="M9.293 2.293a1 1 0 0 1 1.414 0l7 7A1 1 0 0 1 17 11h-1v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6H3a1 1 0 0 1-.707-1.707l7-7Z"
                    clip-rule="evenodd"
                  ></path>
                </svg>
                <span class="sr-only">Home</span>
              </a>
            </div>
          </li>
          ${this.breadCrumbs.map(
            b => html`
              <li class="flex">
                <div class="flex items-center">
                  <svg
                    class="h-8 shrink-0 text-gray-200"
                    viewBox="0 0 24 44"
                    preserveAspectRatio="none"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      d="M.293 0l22 22-22 22h1.414l22-22-22-22H.293z"
                    ></path>
                  </svg>
                  <a
                    href="${b.link}"
                    class="ml-4 text-sm font-medium text-gray-500 hover_text-gray-700"
                    >${b.text}</a
                  >
                </div>
              </li>
            `
          )}
          </li>
        </ol>
      </nav>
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
