/**
 * little trick for getting typings to work in lit
 * "https://cdn.jsdelivr.net/npm/lit/+esm" is declared and "lit" is exported, be aware, "lit" should never be imported on its own so:
 *
 * ❌ import { LitElement, html } from "lit";
 * ✅ import { LitElement, html } from "https://cdn.jsdelivr.net/npm/lit/+esm";
 */

declare module "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js" {
  export { LitElement } from "lit";
  export { css, unsafeCSS } from "lit"; //css stuff
}
declare module "https://cdn.jsdelivr.net/npm/lit-html/static.js" {
  export { html, unsafeStatic } from "lit-html/static";
}
