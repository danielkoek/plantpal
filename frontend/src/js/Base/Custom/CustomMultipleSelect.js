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
export default class CustomMultipleSelect extends SuperBaseHTMLElement {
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
       *
       * selected values
       * @attr
       */
      selectedValues: { type: Array },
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
      /**
       * Number of rows displayed
       * @attr
       */
      rowsSelectList: { type: Number },
    };
  }
  constructor() {
    super();
    this.label = this.label || "";
    this.rowsSelectList = this.rowsSelectList || 4;
    /**
     * @type {Array<string>}
     */
    this.selectedValues = this.selectedValues || [];
    this.loading = this.loading || false;
    this.doNotShowFocusOnValue = this.doNotShowFocusOnValue || false;
    this.doNotShowDefaultText = this.doNotShowDefaultText || false;
    this.defaultText = this.defaultText || "Maak een selectie";
    this.disabled = this.disabled || false;
    /**
     * @type {Array<SelectValue>}
     */
    this.selectValues = this.selectValues || [];
    this.id = this.id || this.label;
  }
  /**
   * @param {Array<string>} values
   */
  selectedValuesResult(values) {
    const searchEvent = new CustomEvent("selected-values-result", {
      detail: values,
      bubbles: true,
      composed: true,
    });
    this.dispatchEvent(searchEvent);
  }
  /**
   * @param {CustomChangeEvent<HTMLSelectElement>} e
   */
  textChange(e) {
    //Empty selected values
    this.selectedValues = [];

    //We need to determine the selected options after a change again
    let options = Array.from(e.target.selectedOptions);
    options.map(option => this.selectedValues.push(option.value));
    this.selectedValuesResult(this.selectedValues);
    var event = new Event("change");
    this.dispatchEvent(event);
  }

  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return `
      ${
        this.label
          ? ` <label
            for="${keyId}_Label"
            class="text-sm font-medium text-blue-700 font-barlow"
          >
            ${this.label}
          </label>`
          : ""
      }
      <div class="flex font-barlow">
        <!-- begin select-->

        <select
          size="${this.rowsSelectList}"
          id="${keyId}_Select"
          class="${
            this.disabled
              ? "rounded bg-gray-200"
              : this.doNotShowFocusOnValue
                ? ""
                : "border-green-400 border-b-2"
          } bg-white-1000 font-barlow focus:outline-none w-full font-semibold text-blue-700"
          ${this.disabled ? "disabled" : ""}
          multiple
        >
          ${
            !this.doNotShowDefaultText
              ? ` <option disabled selected value="">
                ${this.defaultText}
              </option>`
              : ""
          }
          ${this.selectValues
            ?.map(
              o =>
                `<option
                ${this.selectedValues.includes(o.Value) ? "selected" : ""}
                value="${o.Value}"
              >
                ${o.Label}
              </option>`
            )
            .join("")}
        </select>

        <!-- end select-->
        <span class="${this.loading ? "block" : "hidden"} mt-1 ml-1 h-7 w-7">
          ${LoadingIcon()}
        </span>
      </div>
    `;
  }

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    this._cleanupEventListeners();

    if (this.shadowRoot) {
      this._boundHandleChange = this.handleSelectChange.bind(this);
      const select = this.shadowRoot.querySelector("select");
      if (select) {
        select.addEventListener("change", this._boundHandleChange);
      }
    }
  }

  _cleanupEventListeners() {
    if (this.shadowRoot) {
      const select = this.shadowRoot.querySelector("select");
      if (select && this._boundHandleChange) {
        select.removeEventListener("change", this._boundHandleChange);
      }
    }
  }

  _performRender() {
    if (this.shadowRoot) {
      try {
        const content = this.render();
        if (typeof content === "string") {
          this.shadowRoot.innerHTML = content;
        }
        this._setupEventListeners();
      } catch (error) {
        console.error("Render error in", this.constructor.name, error);
      }
    }
  }

  /**
   * @param {any} e
   */
  handleSelectChange(e) {
    this.textChange(e);
  }
}

customElements.define("custom-multiple-select", CustomMultipleSelect);
