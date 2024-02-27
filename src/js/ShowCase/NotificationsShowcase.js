import {
  LitElement,
  html,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
import "../Base/BaseComponent.js";
import "../Base/CustomNotification.js";
import "../Base/CustomButton.js";
import "../Base/CustomInput.js";
import {
  showInfo,
  showWarning,
  showError,
} from "../Service/NotificationService.js";
export default class NotificationsShowcase extends LitElement {
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }
  constructor() {
    super();
    this.text = "Dit is een notificatie";
  }

  render() {
    return html`
      <custom-notification></custom-notification>
      <base-component header="Notifications:">
        <div class="w-80 pb-4">
          <custom-input
            label="To Show"
            .value=${this.text}
            @change=${e => (this.text = e.target.value)}
          ></custom-input>
        </div>
        <div class="flex pt-2">
          <div class="pr-4">
            <custom-button
              @click=${() => showInfo(this.text)}
              textOfButton="Notify good"
            >
            </custom-button>
          </div>
          <div class="pr-4">
            <custom-button
              @click=${() => showWarning(this.text)}
              textOfButton="Notify warning"
            ></custom-button>
          </div>

          <div class="pr-4">
            <custom-button
              @click=${() => showError(this.text)}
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
