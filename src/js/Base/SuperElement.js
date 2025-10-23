import {
  LitElement,
  unsafeCSS,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
import tailwind from "../../css/tailwind.js";
export { html } from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
export class SuperElement extends LitElement {
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [unsafeCSS(tailwind)];
  }
}
