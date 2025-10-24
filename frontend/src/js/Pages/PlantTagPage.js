import PlantTagService from "../API/PlantTagApi.js";
import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
import "../Base/BaseComponent.js";
import "../Components/EditPlantTag.js";
import "../QR/QrCode.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class PlantTagPage extends SuperBaseHTMLElement {
  static getTagName = "plant-tag-page";
  constructor() {
    super();
    const found = new RegExp("(?<user>\\w+)\\/tag\\/(?<tag>\\d+)$", "g").exec(
      new URL(window.location.toString()).pathname
    )?.groups;
    this.tag = found?.tag ?? "";
    this.user = found?.user ?? "";
    this.searching = true;
    this.error = false;
    this.plantTagService = new PlantTagService();
  }

  async connectedCallback() {
    super.connectedCallback();

    this.searching = false;
    try {
      var details = await this.plantTagService.getDetail(this.user, this.tag);
      if (details) {
        this.details = details;
      }
      // console.log(details);
    } catch (e) {
      console.error(e);
      this.error = true;
    }
  }
  render() {
    return `
      <base-component header="Plant tag #${this.tag}">
        <div class="flex"></div>
        <div class="w-32">
          <qr-code text="${location.href}"></qr-code>
        </div>
        <edit-plant-tag user="${this.user}" tag="${this.tag}"></edit-plant-tag>
      </base-component>
    `;
  }
}

customElements.define(PlantTagPage.getTagName, PlantTagPage);
