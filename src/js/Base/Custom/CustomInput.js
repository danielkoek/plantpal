import { SuperElement, html } from "../../Base/SuperElement.js";

export default class CustomInput extends SuperElement {
  static get properties() {
    return {
      /**
       * Label to display
       * @attr
       */
      label: { type: String },
      /**
       * if you want to disable the input
       * @attr
       */
      disabled: { type: Boolean },
      /**
       * if this is set an red line will appear indicating an error
       * @attr
       */
      error: { type: Boolean },
      /**
       * value of the item, this will be automatically updated.
       * @attr
       */
      value: { type: String },
      /**
       * hint of the element
       * @attr
       */
      hint: { type: String },
      /**
       * id of the item
       * @attr
       */
      id: { type: String },
    };
  }
  // make sure if you aren't focused that the internal is set to null
  // this makes sure that if a user deletes all text it comes out allright
  set focused(focus) {
    /** @type {boolean} */
    this.internalFocus = focus;
  }
  // make sure that if there is value set to set is as not focused
  get focused() {
    return this.value ? true : this.internalFocus;
  }
  constructor() {
    super();
    this.label = this.label || "";
    this.disabled = this.disabled || false;
    this.error = this.error || false;
    this.hint = this.hint || "";
    this.value = this.value || "";
    this.id = this.id || "";
  }

  /**
   * @param {CustomChangeEvent<HTMLInputElement>} e
   */
  textChange(e) {
    this.value = e.target.value;
    var event = new Event("change");
    this.dispatchEvent(event);
  }
  /**
   * @param {CustomChangeEvent<HTMLInputElement>} e
   */
  typing(e) {
    this.value = e.target.value;
    var event = new Event("typing");
    this.dispatchEvent(event);
  }
  /**
   * @param {KeyboardEvent<HTMLInputElement>} e
   */
  keyUp(e) {
    if (e.key === "Enter") {
      const enterEvent = new Event("enter-pressed");
      this.dispatchEvent(enterEvent);
    }
    // when somebody makes it empty
    if (e.key === "Backspace" && e.target.value === "") {
      this.textChange(e);
    }
    this.typing(e);
  }

  focusedCalled() {
    this.focused = true;
    this.requestUpdate("focused", false);
  }
  focusedOutCalled() {
    this.focused = false;
    this.requestUpdate("focused", true);
  }
  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return html`
      <div
        class="${this.error
          ? " text-red-900"
          : ""} relative block mt-4 text-sm font-medium leading-6 font-barlow"
      >
        <label
          for="${keyId}_Input"
          class="${this.focused
            ? "-top-8"
            : "top-0 text-gray-400"} absolute block font-medium leading-6 duration-300  py-1-5 left-1 transition-moving-text"
        >
          ${this.label}
        </label>
        <input
          type="text"
          id="${keyId}_Input"
          ?disabled=${this.disabled}
          .value=${this.value}
          class="${this.error
            ? " text-red-900 ring-red-300 focus_ring-2 focus_ring-inset focus_ring-red-500"
            : ""} block w-full text-gray-900 border-0 rounded-md shadow-sm disabled_cursor-not-allowed disabled_bg-gray-50 disabled_text-gray-500 disabled_ring-gray-200 py-1-5 ring-1 ring-inset ring-gray-300  focus_ring-1 focus_ring-inset focus_ring-green-400 sm_text-sm sm_leading-6"
          @change=${
            /**
             * @param {CustomChangeEvent<HTMLInputElement>} e
             */ e => this.textChange(e)
          }
          @focus=${() => {
            this.focusedCalled();
          }}
          @focusout=${() => {
            this.focusedOutCalled();
          }}
          @keyup=${
            /**
             * @param {KeyboardEvent<HTMLInputElement>} e
             */ e => this.keyUp(e)
          }
        />
      </div>
      <div class="text-sm italic text-gray-500">${this.hint}</div>
    `;
  }
}

customElements.define("custom-input", CustomInput);
