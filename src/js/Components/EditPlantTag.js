import LoadingIcon from "../SVG/LoadingIcon.js";
import { SuperElement, html } from "../Base/SuperElement.js";

export default class EditPlantTag extends SuperElement {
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
    return html` <div class="mt-4 flex font-barlow">YO</div> `;
  }
}

customElements.define("edit-plant-tag", EditPlantTag);
