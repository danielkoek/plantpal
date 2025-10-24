import { SuperBaseHTMLElement } from "../SuperBaseHTMLElement.js";

export default class CustomInput extends SuperBaseHTMLElement {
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
  }
  focusedOutCalled() {
    this.focused = false;
  }
  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return `
      <div
        class="${
          this.error ? " text-red-900" : ""
        } font-barlow relative mt-6 block text-sm leading-6 font-medium"
      >
        <label
          for="${keyId}_Input"
          class="${
            this.focused ? "-top-7" : "top-0 text-gray-400"
          } transition-moving-text py-1-5 absolute left-1 block leading-6 font-medium duration-300"
        >
          ${this.label || ""}
        </label>
        <input
          type="text"
          id="${keyId}_Input"
          ${this.disabled ? "disabled" : ""}
          value="${this.value || ""}"
          class="${
            this.error
              ? " text-red-900 ring-red-300 focus:ring-2 focus:ring-inset focus:ring-red-500"
              : ""
          } py-1-5 focus:ring-1 focus:ring-inset focus:ring-green-400 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 disabled:ring-gray-200 sm:text-sm sm:leading-6 block w-full rounded-md border-0 text-gray-900 shadow-sm ring-1 ring-gray-300 ring-inset"
        />
      </div>
      <div class="text-sm italic text-gray-500">${this.hint || ""}</div>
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
      this._boundHandleChange = this.handleInputChange.bind(this);
      this._boundHandleFocus = this.focusedCalled.bind(this);
      this._boundHandleFocusOut = this.focusedOutCalled.bind(this);
      this._boundHandleKeyUp = this.handleKeyUp.bind(this);

      const input = this.shadowRoot.querySelector("input");
      if (input) {
        input.addEventListener("change", this._boundHandleChange);
        input.addEventListener("focus", this._boundHandleFocus);
        input.addEventListener("focusout", this._boundHandleFocusOut);
        input.addEventListener("keyup", this._boundHandleKeyUp);
      }
    }
  }

  _cleanupEventListeners() {
    if (this.shadowRoot) {
      const input = this.shadowRoot.querySelector("input");
      if (input) {
        if (this._boundHandleChange) {
          input.removeEventListener("change", this._boundHandleChange);
        }
        if (this._boundHandleFocus) {
          input.removeEventListener("focus", this._boundHandleFocus);
        }
        if (this._boundHandleFocusOut) {
          input.removeEventListener("focusout", this._boundHandleFocusOut);
        }
        if (this._boundHandleKeyUp) {
          input.removeEventListener("keyup", this._boundHandleKeyUp);
        }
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
  handleInputChange(e) {
    this.textChange(e);
  }

  /**
   * @param {any} e
   */
  handleKeyUp(e) {
    this.keyUp(e);
  }
}

customElements.define("custom-input", CustomInput);
