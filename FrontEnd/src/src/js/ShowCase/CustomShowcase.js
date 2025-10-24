import "../Base/BaseComponent.js";
import "../Base/Custom/CustomButton.js";
import "../Base/Custom/CustomInput.js";
import "../Base/Custom/CustomSelect.js";
import "../Base/Custom/CustomMultipleSelect.js";
import "../Base/Custom/CustomTextarea.js";
import "../Base/Custom/CustomUpload.js";
import { SuperElement, html } from "../Base/SuperElement.js";

export default class CustomShowcase extends SuperElement {
  constructor() {
    super();
  }
  render() {
    return html`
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
            .selectValues=${[
              { Label: "Test 1", Value: "Test1" },
              { Label: "Test 2", Value: "Test2" },
              { Label: "Test 3", Value: "Test3" },
            ]}
          >
          </custom-select>
          <custom-select
            defaultText="Other select option"
            .selectValues=${[
              { Label: "Test 1", Value: "Test1" },
              { Label: "Test 2", Value: "Test2" },
              { Label: "Test 3", Value: "Test3" },
            ]}
          >
          </custom-select>
          <custom-select label="This is a label" value="Test1" disabled .selectValues=${[
            { Label: "Test 1", Value: "Test1" },
            { Label: "Test 2", Value: "Test2" },
            { Label: "Test 3", Value: "Test3" },
          ]}> 
          </custom-select>
          </custom-select>
          <custom-select label="This is a label" value="Test1" readonly  .selectValues=${[
            { Label: "Test 1", Value: "Test1" },
            { Label: "Test 2", Value: "Test2" },
            { Label: "Test 3", Value: "Test3" },
          ]}> 
          </custom-select>
          </custom-select>
          <custom-select
            doNotShowDefaultText
            .selectValues=${[
              { Label: "Test 1", Value: "Test1" },
              { Label: "Test 2", Value: "Test2" },
              { Label: "Test 3", Value: "Test3" },
            ]}
          >
          </custom-select>
          <custom-select
            doNotShowFocusOnValue
            .selectValues=${[
              { Label: "Test 1", Value: "Test1" },
              { Label: "Test 2", Value: "Test2" },
              { Label: "Test 3", Value: "Test3" },
            ]}
          >
          </custom-select>
          <custom-select
            loading
            .selectValues=${[
              { Label: "Test 1", Value: "Test1" },
              { Label: "Test 2", Value: "Test2" },
              { Label: "Test 3", Value: "Test3" },
            ]}
          >
          </custom-select>
        </div>
      </base-component>
      <base-component header="Multi select">
        <div class="flex gap-4 pt-4">
          <custom-multiple-select
            .selectValues=${[
              { Label: "Test 1", Value: "Test1" },
              { Label: "Test 2", Value: "Test2" },
              { Label: "Test 3", Value: "Test3" },
            ]}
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
