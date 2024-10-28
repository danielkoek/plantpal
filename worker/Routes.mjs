export default class Routes {
  /**
   * @returns {Array.<Route>} Routes - all the routes
   */
  static get getRoutes() {
    return [
      {
        name: "Home",
        link: "/home",
        js: "../Pages/HomePage.js",
        uriPattern: "^/$|home",
        roles: null,
      },
      {
        name: "Plant Info",
        link: "/plant-tag-info",
        js: "../Pages/PlantInfoPage.js",
        uriPattern: "^/plant-tag-info$",
        roles: [],
      },
      {
        name: "Admin",
        link: "/admin",
        js: "../Pages/AdminPage.js",
        uriPattern: "^/admin$",
        roles: [],
      },
      {
        name: "Plant page",
        link: null,
        js: "../Pages/PlantPage.js",
        uriPattern: "\\/plant\\/(?<genus>\\w+)\\/(?<cultivar>\\w+)",
        roles: null,
      },
      {
        name: "Plant tag",
        link: null,
        js: "../Pages/PlantTagPage.js",
        uriPattern: `/\\w+/tag/\\d+$`,
        roles: [],
      },
      {
        name: "Design",
        link: null,
        js: "../Pages/DesignPage.js",
        uriPattern: "^/design$",
        roles: [],
      },
      {
        name: "Temp Login redirect",
        link: null,
        js: "../Pages/ThirdPartySignInPage.js",
        uriPattern: "^/google-signin|microsoft-signin|linkedin-signin$",
        roles: null,
      },
    ];
  }
}
