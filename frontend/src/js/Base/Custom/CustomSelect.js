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
export default class CustomSelect extends SuperBaseHTMLElement {
  static get properties() {
    return {
      /**
       * Label to display
       * @attr
       */
      label: { type: String },
      /**
       * should field be disabled
       * @attr
       */
      disabled: { type: Boolean },
      /**
       * should field be disabled
       * @attr
       */
      readonly: { type: Boolean },

      /**
       * current value field
       * @attr
       */
      value: { type: String },
      /**
       * default text to use when none is selected
       * @attr
       */
      defaultText: { type: String },
      /**
       * when enabled, do not show any green border
       * @attr
       */
      doNotShowFocusOnValue: { type: Boolean },
      /**
       * default text to show or not
       * @attr
       */
      doNotShowDefaultText: { type: Boolean },
      /**
       *
       * values used to display
       * @attr
       */
      selectValues: { type: Array },
      /**
       * id of the label you want to see
       * @attr
       */
      id: { type: String },
      /**
       * Shows a searching icon next to the button
       * @attr
       */
      loading: { type: Boolean },
    };
  }
  constructor() {
    super();
    this.label = this.label || "";
    this.value = this.value || "";
    this.loading = this.loading || false;
    this.doNotShowFocusOnValue = this.doNotShowFocusOnValue || false;
    this.doNotShowDefaultText = this.doNotShowDefaultText || false;
    this.defaultText = this.defaultText || "Select an option";
    this.disabled = this.disabled || false;
    this.readonly = this.readonly || false;
    /**
     * @type {Array<SelectValue>}
     */
    this.selectValues = this.selectValues || [];
    this.id = this.id || this.label;
  }

  /**
   * @param {CustomChangeEvent<HTMLInputElement>} e
   */
  textChange(e) {
    this.value = e.target.value;
    var event = new Event("change");
    this.dispatchEvent(event);
  }

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const select = this.shadowRoot?.getElementById(`${keyId}_Select`);
    if (select) {
      select.addEventListener("change", this._handleSelectChange);
    }
  }

  _cleanupEventListeners() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const select = this.shadowRoot?.getElementById(`${keyId}_Select`);
    if (select) {
      select.removeEventListener("change", this._handleSelectChange);
    }
  }

  _performRender() {
    super._performRender();
    this._cleanupEventListeners();
    this._setupEventListeners();
  }

  /**
   * @param {Event} e
   */
  _handleSelectChange = e => {
    this.textChange(/** @type {CustomChangeEvent<HTMLInputElement>} */ (e));
  };

  render() {
    // Safety check - ensure selectValues is initialized
    if (!this.selectValues) {
      this.selectValues = [];
    }

    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return `
      ${
        this.label
          ? `<label
            for="${keyId}_Label"
            class="text-sm font-medium text-blue-700 font-barlow"
          >
            ${this.label}
          </label>`
          : ""
      }
      <div class="flex font-barlow">
        <!-- begin select-->
        ${
          this.readonly
            ? `${this.selectValues.filter(x => x.Value == this.value)[0]?.Label ?? ""}`
            : `<select
              value="${this.value}"
              id="${keyId}_Select"
              class="${
                this.disabled
                  ? " bg-gray-200"
                  : this.doNotShowFocusOnValue
                    ? ""
                    : "border-green-400 border-b-2"
              } font-barlow focus:outline-none w-full rounded-md bg-white font-semibold text-blue-700"
              ${this.disabled ? "disabled" : ""}
            >
              ${
                !this.doNotShowDefaultText
                  ? `<option disabled selected value="">
                    ${this.defaultText}
                  </option>`
                  : ""
              }
              ${this.selectValues
                ?.map(
                  o =>
                    `<option
                    ${this.value === o.Value ? "selected" : ""}
                    value="${o.Value}"
                  >
                    ${o.Label}
                  </option>`
                )
                .join("")}
            </select>`
        }

        <!-- end select-->
        <span class="${this.loading ? "block" : "hidden"} mt-1 ml-1 h-7 w-7">
          ${LoadingIcon()}
        </span>
      </div>
    `;
  }
}

customElements.define("custom-select", CustomSelect);
