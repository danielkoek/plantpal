import { html } from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
import LoadingIcon from "../SVG/LoadingIcon.js";
export default () =>
  html`<div class="flex justify-center">
    <div class="h-16 w-16">${LoadingIcon()}</div>
  </div>`;
