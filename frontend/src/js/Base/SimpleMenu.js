import "./BurgerIcon.js";
import AuthManager from "../API/AuthManager.js";
import "./Custom/CustomButton.js";

import {
  currentRoutes,
  filterNonEmptyName,
  route,
} from "../Service/RouteHelper.js";
import GoogleAuthentication from "../API/GoogleAuthentication.js";
import RouteManager from "../API/RouteManger.js";
import { SuperBaseHTMLElement } from "./SuperBaseHTMLElement.js";

export default class SimpleMenu extends SuperBaseHTMLElement {
  static get properties() {
    return {
      collapse: { type: Boolean, default: false },
      loading: { type: Boolean, default: false },
    };
  }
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
    });
    window.addEventListener("route", async () => {
      await this.buildMenu();
    });

    this._setupEventListeners();
  }

  async buildMenu() {
    this.loading = true;
    this.menu = [];
    this.breadCrumbs = [];
    let routes = this.allRoutes;
    routes = filterNonEmptyName(routes);
    routes.map(route => {
      const menuItem = this.getMenuItems(route);
      if (menuItem) {
        this.menu.push(menuItem);
      }
    });
    this.loading = false;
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
     * @type {string[]}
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

    return `<a
      class="text-blue-500 bg-white group"
      data-link="${route.link ?? ""}"
      data-name="${route.name ?? ""}"
      href="${route.link ?? ""}"
      ><div
        id="Navbar_${route?.name?.replace(/ /g, "_")}"
        class="${
          active ? "border-indigo-500" : "border-transparent"
        } hover:text-blue-700 group-hover:border-gray-500 cursor-pointer border-b-2 bg-white px-3 py-2"
      >
        ${route.name}
      </div>
      ${
        submenuItems.length > 0
          ? `
            <div
              class="z-10 pl-8 bg-white group-hover:block md:absolute md:hidden"
            >
              ${submenuItems.map(item => item).join("")}
            </div>
          `
          : ``
      }
    </a>`;
  }
  /**
   * @param {Route} route
   * @returns {string}
   */
  getSubmenuItem(route) {
    let active = currentRoutes([route]).length === 1;
    if (active)
      this.breadCrumbs.push({ link: route.link ?? "", text: route.name ?? "" });
    let submenu;
    if (route.routes != null)
      submenu = route.routes.map(r => this.getSubmenuItem(r));
    //if (route.link == null) return;
    return `<a
        class="text-blue-500 bg-white hover:bg-blue-200"
        data-link="${route.link ?? "#"}"
        data-name="${route.name ?? ""}"
        href="${route.link ?? "#"}"
        ><div
          id="Navbar_${route?.name?.replace(/ /g, "_")}"
          class="${
            active ? "border-indigo-500" : "border-transparent"
          } hover:border-gray-500 hover:text-blue-700 cursor-pointer rounded-sm border-b-2 bg-white px-3 py-2"
        >
          ${route.name}
        </div>
      </a>
      ${submenu ? `<div class="pl-4">${submenu.join("")}</div>` : ""}`;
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
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    this._cleanupEventListeners();

    if (this.shadowRoot) {
      this._boundHandleClick = this.handleClick.bind(this);
      this.shadowRoot.addEventListener("click", this._boundHandleClick);
    }
  }

  _cleanupEventListeners() {
    if (this.shadowRoot && this._boundHandleClick) {
      this.shadowRoot.removeEventListener("click", this._boundHandleClick);
    }
  }

  /**
   * @param {Event} event
   */
  handleClick(event) {
    const target = /** @type {HTMLElement} */ (event.target);

    // Handle logo click
    if (target.closest("#Navbar_Logo")) {
      event.preventDefault();
      this.route(event, "/", "Home");
      return;
    }

    // Handle burger icon click
    if (target.closest("burger-icon")) {
      this.burgerClicked();
      return;
    }

    // Handle menu item clicks
    const menuLink = target.closest("a[data-link]");
    if (menuLink) {
      event.preventDefault();
      const link = menuLink.getAttribute("data-link");
      const name = menuLink.getAttribute("data-name");
      if (link) {
        this.route(event, link, name ?? "");
      }
      return;
    }

    // Handle custom button clicks
    const customButton = target.closest("custom-button");
    if (customButton) {
      const buttonId = customButton.getAttribute("id");
      if (buttonId === "Navbar_Login") {
        this.login();
      } else if (buttonId === "Navbar_Logout") {
        this.authManager.logout();
      }
      return;
    }
  }

  _performRender() {
    if (this.shadowRoot) {
      try {
        const content = this.render();
        if (typeof content === "string") {
          this.shadowRoot.innerHTML = content;
        }
        this._setupEventListeners();
      } catch (error) {
        console.error("Render error in", this.constructor.name, error);
      }
    }
  }
  render() {
    return `
      <!--NAV-->
      <nav
        class="relative flex flex-wrap items-center justify-between mx-auto bg-white shadow font-barlow print:hidden"
      >
        <div
          id="Navbar_Logo"
          class="flex items-center flex-shrink-0 w-8 p-2 mr-12"
        >
          <a href="/">
            <div class="w-8">
              <svg
                viewBox="13.637 15.282 248.815 254.124"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fill="#3C7DC6"
                  d="M159.92 78.871c-.942-1.98-20.515-24.309-29.676-33.47-4.336-4.336-7.512-7.466-12.592-12.376-3.32-3.208-7.204-7.549-12.015-11.207-1.393 4.514-2.186 6.608-2.999 10.586-.237 1.162-14.34 46.499-16.133 50.769-1.361 3.24-1.986 9.387-1.986 13.192 0 5.524.418 6.915.946 12.209.047.47 2.801 11.37 3.052 11.997.914 2.282 2.823 6.003 4.379 7.875 4.54 5.464 7.104 13.266 29.358 13.848 3.166.083 6.594.081 9.334-.398 3.373-.589 8.973-2.134 11.567-3.799 6.57-4.217 9.218-6.812 13.165-10.759 2.304-2.304 4.048-5.451 5.816-8.586.504-.893 2.769-9.546 2.769-12.74 0-7.261 1.54-14.821-1.446-20.794-1.117-2.234-2.527-4.22-3.539-6.347Zm-64.492-1.4c1.183 3.779.91 5.612 1.539 9.051.505 2.759.841 5.16 1.52 8.103.416 1.803.836 3.293 1.513 5.375.415 1.277 4.443 13.345 6.083 16.276 1.555 2.78 4.506 4.885 6.711 7.09 1.768 1.768 10.06 8.835 11.901 10.002-2.384.506-3.571.608-4.178.507-.895-.149-5.922-1.421-6.66-1.79-1.455-.727-9.914-4.694-12.838-8.592-.779-1.039-4.517-6.08-4.938-7.344-1.249-3.747-1.055-3.548-2.279-7.217-.935-2.808-1.144-5.964-1.266-8.932-.144-3.483-.091-5.524 0-8.161.023-.661.611-5.216.886-6.457.382-1.72.867-3.983 2.006-7.911Zm145.275 82.4c-.942-1.98-20.515-24.309-29.676-33.47-4.336-4.336-7.512-7.466-12.592-12.376-3.32-3.208-7.204-7.549-12.015-11.207-1.393 4.514-2.186 6.608-2.999 10.586-.237 1.162-14.34 46.499-16.133 50.769-1.361 3.24-1.986 9.387-1.986 13.192 0 5.524.418 6.915.946 12.209.047.47 2.801 11.37 3.052 11.997.914 2.282 2.823 6.003 4.379 7.875 4.54 5.464 7.104 13.266 29.358 13.848 3.166.083 6.594.081 9.334-.398 3.373-.589 8.973-2.134 11.567-3.799 6.57-4.217 9.218-6.812 13.165-10.759 2.304-2.304 4.048-5.451 5.816-8.586.504-.893 2.769-9.546 2.769-12.74 0-7.261 1.54-14.821-1.446-20.794-1.117-2.234-2.527-4.22-3.539-6.347Zm-64.492-1.4c1.183 3.779.91 5.612 1.539 9.051.505 2.759.841 5.16 1.52 8.103.416 1.803.836 3.293 1.513 5.375.415 1.277 4.443 13.345 6.083 16.276 1.555 2.78 4.506 4.885 6.711 7.09 1.768 1.768 10.06 8.835 11.901 10.002-2.384.506-3.571.608-4.178.507-.895-.149-5.922-1.421-6.66-1.79-1.455-.727-9.914-4.694-12.838-8.592-.779-1.039-4.517-6.08-4.938-7.344-1.249-3.747-1.055-3.548-2.279-7.217-.935-2.808-1.144-5.964-1.266-8.932-.144-3.483-.091-5.524 0-8.161.023-.661.611-5.216.886-6.457.382-1.72.867-3.983 2.006-7.911Zm-64.2700319 62.2963968c.40172227-2.15554806-2.30849387-31.72482404-4.33519106-44.52093632-.95925762-6.0565378-1.68892543-10.45556935-2.91270253-17.4137957-.80031895-4.54677606-1.39096196-10.34167968-3.13302155-16.12890231-3.78022669 2.83311684-5.65260105 4.06108414-8.64854458 6.80148375-.87474436.80077247-38.932765 29.18963024-42.8931787 31.59023253-3.00549878 1.82123833-7.12425494 6.42689958-9.36078067 9.50520927-3.24692987 4.4690099-3.72637109 5.8400471-6.4109492 10.4333341-.23823562.40786394-4.4170702 10.84491188-4.58254875 11.49969983-.60188612 2.3834132-1.24462437 6.51584893-1.0861293 8.94492377.46127447 7.08901733-2.05031232 14.90805126 15.61146055 28.4594888 2.51256158 1.92807889 5.28704743 3.94139126 7.7853035 5.16440576 3.0750203 1.50609116 8.51364487 3.5477615 11.59089866 3.72546508 7.79393525.45012933 11.46151694-.09281246 16.97469838-.96601121 3.2182341-.50971623 6.4789223-2.03059394 9.75197346-3.52765659.93263747-.42620804 7.85117323-6.09529685 9.72856172-8.67929715 4.26791414-5.87427243 9.95746248-11.08525051 11.0525835-17.67263805.40944193-2.46390094.43607096-4.89938696.86756658-7.21500555Zm-51.35222396-39.0401185c-1.26417618 3.75262608-2.56244956 5.07508866-4.07497392 8.22701552-1.21314799 2.52890983-2.35259246 4.66885574-3.53312412 7.44889947-.72322708 1.70317662-1.25924108 3.15548207-1.93530703 5.23778659-.41486066 1.2770459-4.24954163 13.40786506-4.64555452 16.74306293-.37602365 3.16307449.774096 6.60061176 1.26191035 9.68056238.3911364 2.4695477 2.9456217 13.06079235 3.74907574 15.08702922-2.22611624-.99191923-3.2463736-1.60710147-3.67808053-2.0455983-.6364901-.646612-3.95575476-4.63048184-4.33591628-5.36279518-.7497993-1.443384-5.26152705-9.6248362-5.33590293-14.49707074-.01951459-1.29845395-.0805909-7.57385272.32177444-8.84390811 1.1919719-3.76553141 1.2319518-3.49050655 2.39830182-7.17823998.89407219-2.82129965 2.58004025-5.49740458 4.22588903-7.97027692 1.93076019-2.9024474 3.17330931-4.52249844 4.79692154-6.60238774.40713394-.52124116 3.56020117-3.86069543 4.51212327-4.70304437 1.32003641-1.166975 3.04256937-2.71270425 6.27286314-5.22103478Z"
                />
              </svg>
            </div>
          </a>
        </div>

        <div class="block lg:hidden">
          <burger-icon
            ${this.collapse ? "open" : ""}
          ></burger-icon>
        </div>
        <div
          class="${
            this.collapse ? "" : "hidden"
          } block w-full flex-grow space-x-4 lg:flex lg:w-auto lg:items-center"
        >
          ${this.loading ? this.loadingTemplate() : this.menu.join("")}
          <div class="text-sm lg:flex-grow"></div>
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
                ${this.authManager.getLoginName() || ""}
              </div>
            </div>
            <div>
              ${
                this.authManager.isLoggedIn()
                  ? ` <custom-button
                      id="Navbar_Logout"
                      textOfButton="Logout"
                    ></custom-button>`
                  : `<custom-button
                      id="Navbar_Login"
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
              <a href="/home" class="p-2 text-gray-400 hover:text-gray-500">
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
          ${this.breadCrumbs
            .map(
              b => `
              <li class="flex">
                <div class="flex items-center">
                  <svg
                    class="h-8 text-gray-200 shrink-0"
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
                    class="ml-4 text-sm font-medium text-gray-500 hover:text-gray-700"
                    >${b.text}</a
                  >
                </div>
              </li>
            `
            )
            .join("")}
          </li>
        </ol>
      </nav>
    `;
  }
  loadingTemplate() {
    var loadingMenuItem = ` <div class="animate-pulse">
      <div class="p-4 rounded cursor-pointer lg:mt-0 lg:inline-block">
        <div class="w-24 h-4 bg-gray-300"></div>
      </div>
    </div>`;
    let template = "";
    for (let index = 0; index < 5; index++) {
      template = `${template}${loadingMenuItem}`;
    }
    return template;
  }
}

customElements.define("simple-menu", SimpleMenu);
