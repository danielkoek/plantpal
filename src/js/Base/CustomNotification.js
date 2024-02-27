import {
  LitElement,
  html,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
/**
 * CustomNotification, for popping up a notification
 */
export default class CustomNotification extends LitElement {
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }
  constructor() {
    super();
    this.textToShow = [];
  }
  connectedCallback() {
    super.connectedCallback();
    window.addEventListener(
      "notification",
      /**
       * @param {CustomEvent<CustomNotificationDetail>} e
       */
      e => {
        if (e.detail.title) this.title = e.detail.title;
        this.textToShow = e.detail.description;
        this.type = e.detail.type;
        this.requestUpdate();
      }
    );
  }

  render() {
    if (this.textToShow.length == 0) return;
    let show = "";

    const textItemsTemplate = [];

    textItemsTemplate.push(html`<h4>${this.title}</h4>`);
    for (const i of this.textToShow) {
      textItemsTemplate.push(html`<li>${i}</li>`);
    }

    switch (this.type) {
      case "good":
        show = "bg-green-50 text-green-400  border-green-400 ";
        break;
      case "warning":
        show = "bg-orange-100 text-orange-400 border-orange-400";
        break;
      case "error":
        show = "bg-red-100 text-red-500 border-red-500";
        break;
    }

    return html`<div
      class="${show} fixed left-1-2 top-8 z-30 w-1-2 -translate-x-1-2  transform rounded-lg border-2 font-barlow"
    >
      <div
        @click="${() => {
          const old = this.textToShow;
          this.textToShow = [];
          this.requestUpdate("textToShow", old);
        }}"
        class="absolute top-0 right-4 cursor-pointer text-2xl font-semibold"
      >
        x
      </div>
      <div class="p-4 text-center text-xl font-medium">
        <ul>
          ${textItemsTemplate}
        </ul>
      </div>
    </div>`;
  }
}

customElements.define("custom-notification", CustomNotification);
