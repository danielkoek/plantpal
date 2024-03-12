/**
 * @param {string} href
 */
export const route = href => {
  window.history.pushState({}, "", href);
  window.dispatchEvent(new CustomEvent("route"));
};
/**
 * @returns {Array<Route>} - routes found
 * @param {Array<Route>} routesToCheck -- routes to check
 */
export const currentRoutes = routesToCheck => {
  /**
   * @type {Route[]}
   */
  let routes = [];
  routesToCheck = routesToCheck ?? [];
  flatten(routesToCheck, routes);
  const path = decodeURI(window.location.pathname);
  return routes.filter(r => routeMatch(r, path));
};
/**
 * @param {Array<Route>} routesToCheck
 * @param {Array<Route>} routes
 */
export const flatten = (routesToCheck, routes) => {
  routesToCheck = routesToCheck ?? [];
  routes = routes ?? [];
  routesToCheck.forEach(r => {
    if (r.routes) flatten(r.routes, routes);
    if (r.uriPattern) routes.push(r);
  });
};
/**
 * @returns {Boolean} - route match
 * @param {Route} route - route to check
 * @param {string} path - path to check against
 */
export const routeMatch = (route, path) => {
  if (!route.uriPattern) return false;
  var regexp = new RegExp(route.uriPattern, "gm");
  return regexp.test(path);
};

/**
 * @returns {Array<Route>} Routes - all the routes, that you want to show in the menu
 * @param {Array<Route>} routes - the routes to do the filtering on
 */
export const filterNonEmptyName = routes => {
  return routes.filter(r => r.name != null);
};
