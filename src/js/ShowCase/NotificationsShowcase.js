import "../Base/BaseComponent.js";
import "../Base/Custom/CustomNotification.js";
import "../Base/Custom/CustomButton.js";
import "../Base/Custom/CustomInput.js";
import {
  showInfo,
  showWarning,
  showError,
} from "../Service/NotificationService.js";
import { SuperElement, html } from "../Base/SuperElement.js";
export default class NotificationsShowcase extends SuperElement {
  static getTagName = "notifications-showcase";
  /**
   * Default styling with Tailwind
   */

  constructor() {
    super();
    this.text = "This is a notification";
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

customElements.define(NotificationsShowcase.getTagName, NotificationsShowcase);
