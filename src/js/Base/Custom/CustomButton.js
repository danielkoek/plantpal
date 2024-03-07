import LoadingIcon from "../../SVG/LoadingIcon.js";
import { SuperElement, html } from "../../Base/SuperElement.js";

export default class CustomButton extends SuperElement {
  static getTagName = "custom-button";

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
    this.searching = null;
    this.id = this.id || "";
  }

  showLoading() {}
  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    let buttonCss = "";
    if (this.error)
      buttonCss = this.invert
        ? "bg-white hover_bg-red-300 border border-red-500 text-red-500"
        : "bg-red-500 hover_bg-red-800 text-white";
    else
      buttonCss = this.invert
        ? "bg-white hover_bg-green-200 border border-green-400 text-green-400"
        : "bg-green-400 hover_bg-blue-700 text-white";
    if (this.disabled)
      buttonCss = buttonCss.replace(/(hover_bg-|bg-)\w*-\w*/g, "bg-gray-300"); // remove the existing bg
    return html`
      <div class="flex font-barlow">
        <button
          id="${keyId}_Button"
          class="${buttonCss} rounded p-2 text-sm no-underline focus_outline-none"
          .disabled="${this.disabled}"
          aria-label="${this.textOfButton}"
        >
          ${this.textOfButton}
        </button>
        <span class="${this.searching ? "block" : "hidden"} mt-1 ml-1 h-7 w-7">
          ${LoadingIcon()}
        </span>
      </div>
    `;
  }
}

customElements.define(CustomButton.getTagName, CustomButton);
