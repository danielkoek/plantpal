import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";

export default class EditPlantTag extends SuperBaseHTMLElement {
  static get properties() {
    return {
      /**
       * User currently logged in
       * @attr
       */
      user: { type: String },
      /**
       * Tag that is currently on the page
       * @attr
       */
      tag: { type: String },
    };
  }
  constructor() {
    super();
  }

  showLoading() {}
  render() {
    return `<div class="font-barlow mt-4 flex">YO</div>`;
  }
}

customElements.define("edit-plant-tag", EditPlantTag);
