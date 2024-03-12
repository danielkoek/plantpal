// eslint-disable-next-line import/no-unresolved
import { html } from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
import LoadingIcon from "../SVG/LoadingIcon.js";
export default () =>
  html`<div class="flex justify-center">
    <div class="h-16 w-16">${LoadingIcon()}</div>
  </div>`;
