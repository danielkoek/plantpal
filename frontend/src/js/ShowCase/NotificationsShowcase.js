import "../Base/BaseComponent.js";
import "../Base/Custom/CustomButton.js";
import "../Base/Custom/CustomInput.js";
import {
  showInfo,
  showWarning,
  showError,
} from "../Service/NotificationService.js";
import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
export default class NotificationsShowcase extends SuperBaseHTMLElement {
  static get properties() {
    return {
      text: { type: String },
    };
  }

  constructor() {
    super();
    this.text = "This is a notification";
  }

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    const input = this.shadowRoot?.querySelector("custom-input");
    const buttons = this.shadowRoot?.querySelectorAll("custom-button");

    if (input) {
      input.addEventListener("change", this._handleInputChange);
    }
    if (buttons && buttons.length >= 3) {
      buttons[0]?.addEventListener("click", this._handleInfoClick);
      buttons[1]?.addEventListener("click", this._handleWarningClick);
      buttons[2]?.addEventListener("click", this._handleErrorClick);
    }
  }

  _cleanupEventListeners() {
    const input = this.shadowRoot?.querySelector("custom-input");
    const buttons = this.shadowRoot?.querySelectorAll("custom-button");

    if (input) {
      input.removeEventListener("change", this._handleInputChange);
    }
    if (buttons && buttons.length >= 3) {
      buttons[0]?.removeEventListener("click", this._handleInfoClick);
      buttons[1]?.removeEventListener("click", this._handleWarningClick);
      buttons[2]?.removeEventListener("click", this._handleErrorClick);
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
  _handleInputChange = e => {
    this.text = /** @type {CustomChangeEvent<HTMLInputElement>} */ (
      e
    ).target.value;
  };

  _handleInfoClick = () => {
    showInfo(this.text);
  };

  _handleWarningClick = () => {
    showWarning(this.text);
  };

  _handleErrorClick = () => {
    showError(this.text);
  };

  render() {
    return `
      <base-component header="Notifications try out:">
        <div class="w-80 pb-4">
          <custom-input
            label="To Show"
            value="${this.text}"
          ></custom-input>
        </div>
        <div class="flex pt-2">
          <div class="pr-4">
            <custom-button
              textOfButton="Notify good"
            >
            </custom-button>
          </div>
          <div class="pr-4">
            <custom-button
              textOfButton="Notify warning"
            ></custom-button>
          </div>

          <div class="pr-4">
            <custom-button
              textOfButton="Notify error"
            >
            </custom-button>
          </div>
        </div>
      </base-component>
    `;
  }
}

customElements.define("notifications-showcase", NotificationsShowcase);
