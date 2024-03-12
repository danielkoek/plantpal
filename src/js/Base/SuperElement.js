// eslint-disable-next-line import/no-unresolved
import { LitElement } from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
import tailwind from "../../css/tailwind.js";
// eslint-disable-next-line import/no-unresolved
export { html } from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
export class SuperElement extends LitElement {
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }
}
