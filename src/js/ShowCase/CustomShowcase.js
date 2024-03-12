import "../Base/BaseComponent.js";
import "../Base/Custom/CustomButton.js";
import "../Base/Custom/CustomInput.js";

import { SuperElement, html } from "../Base/SuperElement.js";
export default class CustomShowcase extends SuperElement {
  constructor() {
    super();
    this.text = "This is a notification";
  }
  render() {
    return html`
      <base-component header="Different custom components">
        <div class="w-80 pb-4">
          <custom-input
            label="Example of input"
            .value=${this.text}
            @change=${(/** @type {CustomChangeEvent<HTMLInputElement>} */ e) =>
              (this.text = e.target.value)}
          ></custom-input>
        </div>
        <div class="w-80 pb-4">
          <custom-button textOfButton="Example of button"></custom-button>
        </div>
      </base-component>
    `;
  }
}

customElements.define("custom-showcase", CustomShowcase);
