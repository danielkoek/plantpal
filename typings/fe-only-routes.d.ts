declare type Link = { name: string; link?: string };

/**
 * @typedef {Route}
 * @property {string} name - name to display
 * @property {boolean} hasPower - Indicates whether the Power component is present.
 * @property {boolean} hasWisdom - Indicates whether the Wisdom component is present.
 */
declare type Route = {
  // name to display
  name?: string;
  // link to the page, if not filled, don't show it in any menu

  /**
   * JS to load, can be null if no js needs to be loaded
   * @type {?string}
   */
  link?: string;
  js?: string;
  // url pattern to match, if match, then display this page
  uriPattern?: string;
  // roles indicating who can see this page, null is anybody
  roles: Array<string>;
  // if filled, the menu has sub items
  routes?: Array<Route>;
};
