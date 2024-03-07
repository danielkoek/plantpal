import { SuperElement, html } from "../../Base/SuperElement.js";

import LoadingIcon from "../../SVG/LoadingIcon.js";
export default class CustomSelect extends SuperElement {
  static getTagName = "custom-select";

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
    this.defaultText = this.defaultText || "Maak een selectie";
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

  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return html`
      ${this.label
        ? html` <label
            for="${keyId}_Label"
            class="font-barlow text-sm font-medium text-blue-700"
          >
            ${this.label}
          </label>`
        : ""}
      <div class="flex font-barlow">
        <!-- begin select-->
        ${this.readonly
          ? html`${this.selectValues.filter(x => x.Value == this.value)[0]
              ?.Label}`
          : html`<select
              .value=${this.value}
              id="${keyId}_Select"
              class="${this.disabled
                ? "rounded bg-gray-200"
                : this.doNotShowFocusOnValue
                  ? ""
                  : "border-green-400 border-b-2"} w-full bg-white-1000 font-barlow font-semibold text-blue-700 focus_outline-none 
          "
              @change=${
                /**
                 * @param {CustomChangeEvent<HTMLInputElement>} e
                 */ e => this.textChange(e)
              }
              ?disabled=${this.disabled}
            >
              ${!this.doNotShowDefaultText
                ? html` <option disabled selected value="">
                    ${this.defaultText}
                  </option>`
                : ""}
              ${this.selectValues?.map(
                o =>
                  html`<option
                    .selected=${this.value === o.Value}
                    value="${o.Value}"
                  >
                    ${o.Label}
                  </option>`
              )}
            </select>`}

        <!-- end select-->
        <span class="${this.loading ? "block" : "hidden"} mt-1 ml-1 h-7 w-7">
          ${LoadingIcon()}
        </span>
      </div>
    `;
  }
}

customElements.define(CustomSelect.getTagName, CustomSelect);
