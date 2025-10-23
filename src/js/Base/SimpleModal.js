import { SuperElement, html } from "../Base/SuperElement.js";
import "./Custom/CustomButton.js";
import "./BaseComponent.js";
const DeniedIcon = (fill = "fill-red-500") => html`
  <svg
    class="${fill}"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 1280 1280"
  >
    <path
      d="M107 107L0 214l213 213 214 213-214 213L0 1066l107 107 106 107 214-213 213-214 213 214 213 213 107-107 107-107-213-213-214-213 214-213 213-214-107-106L1066 0 854 213 640 427 427 213 213 0 107 107z"
    />
  </svg>
`;

export default class SimpleModal extends SuperElement {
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
          class="fixed top-0 left-0 z-10 h-screen w-screen bg-gray-200 opacity-80"
        ></div>
        <!--Positioning modal box + fixing opacity -->
        <div
          id="overlay"
          @click=${(/** @type {CustomChangeEvent<HTMLInputElement>} */ e) =>
            this.checkHide(e)}
          class="fixed top-0 left-0 z-20 flex h-full w-full items-center justify-center"
        >
          <base-component class="min-w-1-3">
            <div class="relative">
              <div
                id="${keyId}Close_Icon"
                class="absolute top-0 right-0 h-6 w-6 cursor-pointer"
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
