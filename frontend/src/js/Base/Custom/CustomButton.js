import { SuperBaseHTMLElement } from "../SuperBaseHTMLElement.js";
const LoadingIcon = (color = "stroke-gray-500") => `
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
export default class CustomButton extends SuperBaseHTMLElement {
  static get properties() {
    return {
      /**
       * Make the inverted
       * @attr
       */
      invert: { type: Boolean },
      /**
       * Make the button disabled
       * @attr
       */
      error: { type: Boolean },
      /**
       * Text to display on the Button
       * @attr
       */
      textOfButton: { type: String },
      /**
       * Id to set
       * @attr
       */
      id: { type: String },
      /**
       * Make the button disabled
       * @attr
       */
      disabled: { type: Boolean },
      /**
       * Shows a searching icon next to the button
       * @attr
       */
      searching: { type: Boolean },
    };
  }
  constructor() {
    super();
    this.error = false;
    this.invert = false;
    this.textOfButton = "";
    this.disabled = false;
    /**
     * @type {Boolean}
     */
    this.searching = false;
    this.id = this.id || "";
  }

  showLoading() {}
  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    let buttonCss = "";
    if (this.error)
      buttonCss = this.invert
        ? "bg-white hover:bg-red-300 border border-red-500 text-red-500"
        : "bg-red-500 hover:bg-red-800 text-white";
    else
      buttonCss = this.invert
        ? "bg-white hover:bg-emerald-200 border border-emerald-400 text-emerald-400"
        : "bg-emerald-400 hover:bg-indigo-500 text-white";
    if (this.disabled)
      buttonCss = buttonCss.replace(/(hover:bg-|bg-)\w*-\w*/g, "bg-gray-300"); // remove the existing bg
    return `
      <div class="flex font-barlow">
        <button
          id="${keyId}_Button"
          class="${buttonCss} rounded p-2 text-sm no-underline focus:outline-none flex"
          ${this.disabled ? "disabled" : ""}
          aria-label="${this.textOfButton}"
        >
          <span></span>${this.textOfButton}</span>
          <span class="${this.searching ? "block" : "hidden"} mt-1 ml-1 h-4 w-4">
            ${LoadingIcon("stroke-white")}
          </span>
        </button>
      </div>
    `;
  }
}

customElements.define("custom-button", CustomButton);
