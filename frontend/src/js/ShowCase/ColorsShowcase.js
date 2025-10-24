import "../Base/BaseComponent.js";
import tailwind from "../../css/tailwind.js";
import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class ColorsShowcase extends SuperBaseHTMLElement {
  render() {
    let values = [];
    if (tailwind.styleSheet)
      for (let i = 0; i < tailwind.styleSheet.cssRules.length; i++) {
        let value = tailwind.styleSheet.cssRules.item(i);
        // @ts-ignore
        let match = value?.selectorText?.match(/(bg)-(.*)-(\d+)/);
        if (match) {
          // eg .bg-red-300 becomes bg-red-300
          // @ts-ignore
          const cssProp = value.selectorText.substring(1).split(":")[0];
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

    return `
      <base-component header="Current colors used:">
        <div class="flex">
          ${values
            .map(c => {
              return `<!-- color-->
              <div class="p-4">
                <h2 class="pr-4 pb-4">${c.color}</h2>
                ${c.props
                  .map(i => {
                    let css = i.value.match(/opacity/)
                      ? "bg-black " + i.value
                      : i.value;
                    return `
                    <div class="flex border border-gray-100" title="${css}">
                      <div class="${css} h-8 w-8"></div>
                      <div class="p-1 pl-4">
                        ${css.includes("_") ? css.split("_")[0] + " " : ""}${i.number}
                      </div>
                    </div>
                  `;
                  })
                  .join("")}
              </div>`;
            })
            .join("")}
        </div>
      </base-component>
    `;
  }
}

customElements.define("colors-showcase", ColorsShowcase);
