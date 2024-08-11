import { html } from "../Base/SuperElement.js";
export default (fill = "fill-red-500") => html`
  <svg
    class="${fill}"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 1280 1280"
  >
    <path
      d="M107 107L0 214l213 213 214 213-214 213L0 1066l107 107 106 107 214-213 213-214 213 214 213 213 107-107 107-107-213-213-214-213 214-213 213-214-107-106L1066 0 854 213 640 427 427 213 213 0 107 107z"
    />
  </svg>
`;
