import { html } from "https://cdn.jsdelivr.net/npm/lit-html/static.js";
const LoadingIcon = (color = "stroke-gray-500") => html`
  <svg class="${color}" preserveAspectRatio="xMidYMid" viewBox="0 0 100 100">
    <circle
      cx="50"
      cy="50"
      r="35"
      fill="none"
      stroke-dasharray="164.9 57"
      stroke-width="10"
      transform="rotate(136.5 50 50)"
    >
      <animateTransform
        attributeName="transform"
        dur="1s"
        keyTimes="0;1"
        repeatCount="indefinite"
        type="rotate"
        values="0 50 50;360 50 50"
      />
    </circle>
  </svg>
`;
export default () =>
  html`<div class="flex justify-center">
    <div class="h-16 w-16">${LoadingIcon()}</div>
  </div>`;
