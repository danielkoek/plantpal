import { SuperElement, html } from "../../Base/SuperElement.js";

export default class CustomInput extends SuperElement {
  static getTagName = "custom-input";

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
      <div class="relative mt-4 font-barlow font-semibold text-blue-700">
        <input
          type="text"
          id="${keyId}_Input"
          ?disabled=${this.disabled}
          .value=${this.value}
          class="${this.focused ? "border-green-400" : "border-gray-200"}${this
            .error
            ? "rounded bg-red-500"
            : ""} ${this.disabled
            ? "rounded bg-gray-200"
            : ""} w-full border-b-2 p-1 font-semibold text-blue-700 focus_outline-none"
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
        <label
          for="${keyId}_Input"
          class="${this.focused
            ? "-top-4 text-sm"
            : "top-0 text-lg"} absolute left-1 font-medium transition-moving-text duration-300"
        >
          ${this.label}
        </label>
      </div>
      <div class="text-sm italic text-gray-500">${this.hint}</div>
    `;
  }
}

customElements.define(CustomInput.getTagName, CustomInput);
