declare type Link = { name: string; link?: string };

declare type Route = {
  // name to display
  name?: string;
  // link to the page, if not filled, don't show it in any menu
  link?: string;
  // JS to load, can be null if no js needs to be loaded
  js?: string;
  // url pattern to match, if match, then display this page
  uriPattern?: string;
  // roles indicating who can see this page, null is anybody
  roles: Array<string>;
  // if filled, the menu has sub items
  routes?: Array<Route>;
};
