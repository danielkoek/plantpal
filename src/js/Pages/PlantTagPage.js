import PlantTagService from "../API/PlantTagApi.js";
import { SuperElement, html } from "../Base/SuperElement.js";

/**
 * HomePage, very basic welcome home controller
 */
export default class PlantTagPage extends SuperElement {
  static getTagName = "plant-tag-page";
  constructor() {
    super();
    this.searching = true;
    this.error = false;
    this.plantTagService = new PlantTagService();
  }

  async connectedCallback() {
    super.connectedCallback();
    let path = new URL(window.location.toString()).pathname;
    this.searching = false;
    this.requestUpdate("searching", true);
    try {
      const regex = new RegExp("(?<user>\\w+)\\/tag\\/(?<tag>\\d+)$", "g");
      const found = regex.exec(path).groups;
      var details = await this.plantTagService.getPlantTagDetail(
        found.user,
        found.tag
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
      <base-component header="Plant tag">
        <div class="p-8 text-left">
          <h1>Welcome</h1>
          <div class="pt-4">Looking up your tag</div>
        </div>
      </base-component>
    `;
  }
}

customElements.define(PlantTagPage.getTagName, PlantTagPage);
