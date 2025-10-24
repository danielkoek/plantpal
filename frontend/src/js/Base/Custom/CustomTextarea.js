import { SuperBaseHTMLElement } from "../SuperBaseHTMLElement.js";

export default class CustomTextarea extends SuperBaseHTMLElement {
  static get properties() {
    return {
      /**
       * Label to display
       * @attr
       */
      label: { type: String },
      /**
       * if set, field is disabled
       * @attr
       */
      disabled: { type: Boolean },
      /**
       * value of the item, this will be automatically updated.
       * @attr
       */
      value: { type: String },
      /**
       * hint to display to the user
       * @attr
       */
      hint: { type: String },
      /**
       * id for testing purposes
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

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const textarea = this.shadowRoot?.getElementById(keyId);
    if (textarea) {
      textarea.addEventListener("change", this._handleChange);
      textarea.addEventListener("focus", this._handleFocus);
      textarea.addEventListener("focusout", this._handleFocusOut);
      textarea.addEventListener("keyup", this._handleKeyUp);
    }
  }

  _cleanupEventListeners() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const textarea = this.shadowRoot?.getElementById(keyId);
    if (textarea) {
      textarea.removeEventListener("change", this._handleChange);
      textarea.removeEventListener("focus", this._handleFocus);
      textarea.removeEventListener("focusout", this._handleFocusOut);
      textarea.removeEventListener("keyup", this._handleKeyUp);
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
  _handleChange = e => {
    this.textChange(/** @type {CustomChangeEvent<HTMLInputElement>} */ (e));
  };

  _handleFocus = () => {
    this.focusedCalled();
  };

  _handleFocusOut = () => {
    this.focusedOutCalled();
  };

  /**
   * @param {KeyboardEvent<HTMLInputElement>} e
   */
  _handleKeyUp = e => {
    this.keyUp(/** @type {KeyboardEvent<HTMLInputElement>} */ (e));
  };

  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return `
      <div class="font-barlow relative font-semibold text-blue-700">
        <textarea
          id="${keyId}"
          ${this.disabled ? "disabled" : ""}
          class="${this.focused ? " border-green-400" : " border-gray-200"} ${
            this.disabled ? "rounded bg-gray-200" : ""
          } focus:outline-none h-32 w-full border p-1 font-semibold text-blue-700"
        >${this.value}</textarea>
      </div>
    `;
  }
}

customElements.define("custom-textarea", CustomTextarea);
