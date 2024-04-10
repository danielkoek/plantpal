export default class Routes {
  /**
   * @returns {Array.<Route>} Routes - all the routes
   */
  static get getRoutes() {
    return [
      {
        name: "Home",
        js: "../Pages/HomePage.js",
        uriPattern: "^/$|home",
        roles: null,
      },
      {
        name: "Plant tag",
        link: null,
        js: "../Pages/PlantTagPage.js",
        uriPattern: `/\\w+/tag/\\d+$`,
        roles: null,
      },
      {
        name: "Design",
        link: null,
        js: "../Pages/DesignPage.js",
        uriPattern: "^/design$",
        roles: null,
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
