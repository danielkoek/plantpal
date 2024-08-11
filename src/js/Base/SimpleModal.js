import { SuperElement, html } from "../Base/SuperElement.js";
//@ts-ignore
import tailwind from "../../css/tailwind.js";
import "./Custom/CustomButton.js";
import "./BaseComponent.js";
import DeniedIcon from "../SVG/DeniedIcon.js";

export default class SimpleModal extends SuperElement {
  static get styles() {
    return [tailwind];
  }

  static get properties() {
    return {
      disabled: { type: Boolean },
      /**
       * Custom html for the button
       */
      customButton: { type: Object },
      /**
       * shows a link instead of a button
       */
      buttonLink: { type: Boolean },
      /**
       * show error button
       */
      buttonInvert: { type: Boolean },
      /**
       * show error button
       */
      buttonError: { type: Boolean },

      /**
       * Button text
       */
      textOfButton: { type: String },
      /**
       * Button text
       */
      id: { type: String },
      /**
       * State changes when clicked on button.
       */
      modalVisible: { type: Boolean, reflect: true },
    };
  }

  constructor() {
    super();
    this.disabled = false;
    this.buttonLink = false;
    this.buttonInvert = false;
    this.buttonError = false;
    this.modalVisible = false;
    this.textOfButton = "Open";
    this.id = this.id || "";
    this.customButton = false;
  }
  toggleAndDispatch() {
    this.toggleModal();
    if (this.disabled) return;
    this.dispatchEvent(
      new CustomEvent("toggle-modal", {
        detail: { id: this.id, modalVisible: this.modalVisible },
        composed: true,
        bubbles: true,
      })
    );
  }
  toggleModal() {
    this.modalVisible = !this.modalVisible;
    this.requestUpdate("modalVisible", !this.modalVisible);
  }

  render() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return html`<div
        class="cursor-pointer"
        @click=${() => this.toggleAndDispatch()}
      >
        ${this.customButton
          ? html`${this.customButton} `
          : this.buttonLink
            ? html`<a id="${keyId}_Open_Link" class="font-light">
                ${this.textOfButton}
              </a>`
            : html`<custom-button
                id="${keyId}_Open_Button"
                ?disabled=${this.disabled}
                ?error=${this.buttonError}
                ?invert=${this.buttonInvert}
                textOfButton=${this.textOfButton}
              ></custom-button>`}
      </div>
      <!--fade in effect for modal -->
      <div
        class="${this.modalVisible
          ? "visible opacity-100"
          : "invisible opacity-0"} transition-opacity delay-200 duration-100 ease-in"
      >
        <!--Background overlay -->
        <div
          id="overlay"
          class="fixed left-0 top-0 z-10 h-screen w-screen bg-gray-200 opacity-80"
        ></div>
        <!--Positioning modal box + fixing opacity -->
        <div
          id="overlay"
          @click=${(/** @type {CustomChangeEvent<HTMLInputElement>} */ e) =>
            this.checkHide(e)}
          class="fixed left-0 top-0 z-20 flex h-full w-full items-center justify-center"
        >
          <base-component class="min-w-1-3">
            <div class="relative">
              <div
                id="${keyId}Close_Icon"
                class="absolute right-0 top-0 h-6 w-6 cursor-pointer"
                title="Close"
                @click=${() => this.toggleAndDispatch()}
              >
                ${DeniedIcon("fill-blue-700")}
              </div>
              <div class="p-8" @toggle-modal=${() => this.toggleModal()}>
                <slot> </slot>
              </div>
            </div>
          </base-component>
        </div>
      </div> `;
  }
  /**
   * @param {CustomChangeEvent<HTMLInputElement>} e
   */
  checkHide(e) {
    if (e.target.id === "overlay") this.toggleModal();
  }
}
customElements.define("simple-modal", SimpleModal);
