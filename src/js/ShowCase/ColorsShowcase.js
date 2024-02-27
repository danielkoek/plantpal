import {
  LitElement,
  html,
} from "https://cdn.jsdelivr.net/gh/lit/dist/core/lit-core.min.js";
// @ts-ignore
import tailwind from "../../css/tailwind.js";
import "../Base/BaseComponent.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class ColorsShowcase extends LitElement {
  /**
   * Default styling with Tailwind
   */
  static get styles() {
    return [tailwind];
  }

  render() {
    let values = [];
    for (let i = 0; i < tailwind.styleSheet.cssRules.length; i++) {
      let value = tailwind.styleSheet.cssRules.item(i);
      let match = value?.selectorText?.match(/(\.bg)-(.*)-(\d.*)/);
      if (match) {
        // eg .bg-red-300 becomes bg-red-300
        const cssProp = value.selectorText.substring(1);
        //300
        const number = match[3];
        //red
        const color = match[2];
        let alreadyExists = values.find(i => i.color === color);
        if (alreadyExists) {
          alreadyExists.props.push({
            number: match[3],
            value: cssProp,
          });
        } else {
          values.push({
            color: color,
            props: [{ number: number, value: cssProp }],
          });
        }
      }
    }

    return html`
      <base-component header="Colors:">
        <div class="flex">
          ${values.map(c => {
            return html` <!-- color-->
              <div class="p-4">
                <h2 class="pb-4 pr-4">${c.color}</h2>
                ${c.props.map(i => {
                  let css = i.value.match(/opacity/)
                    ? "bg-black-1000 " + i.value
                    : i.value;
                  return html`
                    <div class="flex border border-gray-100" title=${css}>
                      <div class="${css} h-8 w-8"></div>
                      <div class="p-1 pl-4">${i.number}</div>
                    </div>
                  `;
                })}
              </div>`;
          })}
        </div>
      </base-component>
    `;
  }
}

customElements.define("colors-showcase", ColorsShowcase);
