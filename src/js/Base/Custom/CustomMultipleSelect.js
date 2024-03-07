import { SuperElement, html } from "../../Base/SuperElement.js";

import LoadingIcon from "../../SVG/LoadingIcon.js";
export default class CustomMultipleSelect extends SuperElement {
  static getTagName = "custom-multiple-select";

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

        <select
          size="${this.rowsSelectList}"
          id="${keyId}_Select"
          class="${this.disabled
            ? "rounded bg-gray-200"
            : this.doNotShowFocusOnValue
              ? ""
              : "border-green-400 border-b-2"} w-full bg-white-1000 font-barlow font-semibold text-blue-700 focus_outline-none 
          "
          @change=${
            /**
             * @param {CustomChangeEvent<HTMLSelectElement>} e
             */ e => this.textChange(e)
          }
          ?disabled=${this.disabled}
          multiple
        >
          ${!this.doNotShowDefaultText
            ? html` <option disabled selected value="">
                ${this.defaultText}
              </option>`
            : ""}
          ${this.selectValues?.map(
            o =>
              html`<option
                .selected=${this.selectedValues.includes(o.Value)}
                value="${o.Value}"
              >
                ${o.Label}
              </option>`
          )}
        </select>

        <!-- end select-->
        <span class="${this.loading ? "block" : "hidden"} mt-1 ml-1 h-7 w-7">
          ${LoadingIcon()}
        </span>
      </div>
    `;
  }
}

customElements.define(CustomMultipleSelect.getTagName, CustomMultipleSelect);
