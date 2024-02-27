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
    ];
  }
}
