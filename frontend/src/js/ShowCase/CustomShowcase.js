import "../Base/BaseComponent.js";
import "../Base/Custom/CustomButton.js";
import "../Base/Custom/CustomInput.js";
import "../Base/Custom/CustomSelect.js";
import "../Base/Custom/CustomMultipleSelect.js";
import "../Base/Custom/CustomTextarea.js";
import "../Base/Custom/CustomUpload.js";
import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";

export default class CustomShowcase extends SuperBaseHTMLElement {
  constructor() {
    super();
  }
  render() {
    return `
      <base-component header="Inputs">
        <div class="grid grid-cols-1 gap-4 pt-4 w-80">
          <custom-input label="Example of input"> </custom-input>
          <custom-input
            label="Example of input with value"
            value="I am prefilled"
          >
          </custom-input>
          <custom-input label="Example of input error" error> </custom-input>
          <custom-input label="Example of input disabled" disabled>
          </custom-input>
          <custom-input label="Example of input hint" hint="Some hint">
          </custom-input>
        </div>
      </base-component>
      <base-component header="Buttons">
        <div class="flex gap-4 pt-4">
          <custom-button textOfButton="Button"></custom-button>
          <custom-button invert textOfButton="Inverted button"> </custom-button>
          <custom-button error textOfButton="Error Button"></custom-button>
          <custom-button searching textOfButton="Searching button">
          </custom-button>
          <custom-button disabled textOfButton="Disabled button">
          </custom-button>
        </div>
      </base-component>
      <base-component header="Select">
        <div class="flex gap-4 pt-4">
          <custom-select
            label="This is a label"
          >
          </custom-select>
          <custom-select
            defaultText="Other select option"
          >
          </custom-select>
          <custom-select label="This is a label" value="Test1" disabled> 
          </custom-select>
          <custom-select label="This is a label" value="Test1" readonly> 
          </custom-select>
          <custom-select
            doNotShowDefaultText
          >
          </custom-select>
          <custom-select
            doNotShowFocusOnValue
          >
          </custom-select>
          <custom-select
            loading
          >
          </custom-select>
        </div>
      </base-component>
      <base-component header="Multi select">
        <div class="flex gap-4 pt-4">
          <custom-multiple-select
          ></custom-multiple-select>
        </div>
      </base-component>
      <base-component header="Upload">
        <div class="flex gap-4 pt-4">
          <custom-upload></custom-upload>
        </div>
      </base-component>
      <base-component header="Text area">
        <div class="flex gap-4 pt-4">
          <custom-textarea></custom-textarea>
        </div>
      </base-component>
    `;
  }
}

customElements.define("custom-showcase", CustomShowcase);
