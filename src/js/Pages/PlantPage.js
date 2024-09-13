import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/BaseComponent.js";
import PlantInfoService from "../API/PlantInfoApi.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class PlantPage extends SuperElement {
  static getTagName = "plant-page";
  constructor() {
    super();
    const found = new RegExp(
      "\\/plant\\/(?<genus>\\w+)\\/(?<cultivar>\\w+)",
      "g"
    ).exec(new URL(window.location.toString()).pathname)?.groups;
    this.genus = found?.genus ?? "";
    this.cultivar = found?.cultivar ?? "";
    this.searching = true;
    this.error = false;
    this.plantInfoService = new PlantInfoService();
  }

  async connectedCallback() {
    super.connectedCallback();

    this.searching = false;
    this.requestUpdate("searching", true);
    try {
      var details = await this.plantInfoService.GetPlantInfoDetails(
        this.genus,
        this.cultivar
      );
      if (details) {
        this.details = details;
      }
    } catch (e) {
      console.error(e);
      this.error = true;
      this.requestUpdate("error", false);
    }
  }
  render() {
    return html`
      <base-component header="Plant info for ${this.cultivar}">
      </base-component>
    `;
  }
}

customElements.define(PlantPage.getTagName, PlantPage);
