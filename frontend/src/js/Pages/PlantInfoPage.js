// @ts-nocheck
import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
import "../Base/BaseComponent.js";
import PlantInfoApi from "../API/PlantInfoApi.js";
import Loading from "../Base/Loading.js";
import "../Base/Custom/CustomInput.js";
import "../Base/Custom/CustomButton.js";
import "../Base/SimpleModal.js";
const DeniedIcon = (fill = "fill-red-500") => `
  <svg
    class="${fill}"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 1280 1280"
  >
    <path
      d="M107 107L0 214l213 213 214 213-214 213L0 1066l107 107 106 107 214-213 213-214 213 214 213 213 107-107 107-107-213-213-214-213 214-213 213-214-107-106L1066 0 854 213 640 427 427 213 213 0 107 107z"
    />
  </svg>
`;
import "../Base/TableResults.js";

/**
 * PlantInfoPage, very basic welcome home controller
 */
export default class PlantInfoPage extends SuperBaseHTMLElement {
  static get properties() {
    return {
      searching: { type: Boolean },
      error: { type: Boolean },
      addingPlant: { type: Boolean },
      genus: { type: String },
      cultivar: { type: String },
      plantList: { type: Array },
    };
  }

  static getTagName = "plant-info-page";
  constructor() {
    super();
    this.searching = true;
    this.error = false;
    this.addingPlant = false;
    this.genus = "";
    this.cultivar = "";
    this.plantList = [];
    this.plantInfoApi = new PlantInfoApi();
  }

  async connectedCallback() {
    super.connectedCallback();
    await this.getPlantInfoList();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    const inputs = this.shadowRoot?.querySelectorAll("custom-input");
    const button = this.shadowRoot?.querySelector("custom-button");

    if (inputs && inputs.length >= 2) {
      inputs[0]?.addEventListener("typing", this._handleGenusTyping);
      inputs[0]?.addEventListener("change", this._handleGenusChange);
      inputs[1]?.addEventListener("typing", this._handleCultivarTyping);
      inputs[1]?.addEventListener("change", this._handleCultivarChange);
    }
    if (button) {
      button.addEventListener("click", this._handleAddPlantClick);
    }
  }

  _cleanupEventListeners() {
    const inputs = this.shadowRoot?.querySelectorAll("custom-input");
    const button = this.shadowRoot?.querySelector("custom-button");

    if (inputs && inputs.length >= 2) {
      inputs[0]?.removeEventListener("typing", this._handleGenusTyping);
      inputs[0]?.removeEventListener("change", this._handleGenusChange);
      inputs[1]?.removeEventListener("typing", this._handleCultivarTyping);
      inputs[1]?.removeEventListener("change", this._handleCultivarChange);
    }
    if (button) {
      button.removeEventListener("click", this._handleAddPlantClick);
    }
  }

  _performRender() {
    super._performRender();
    this._cleanupEventListeners();
    this._setupEventListeners();
  }

  /**
   * @param {Event} e
   */
  _handleGenusTyping = e => {
    this.genus = /** @type {CustomChangeEvent<HTMLInputElement>} */ (
      e
    ).target.value;
  };

  /**
   * @param {Event} e
   */
  _handleGenusChange = e => {
    this.genus = /** @type {CustomChangeEvent<HTMLInputElement>} */ (
      e
    ).target.value;
  };

  /**
   * @param {Event} e
   */
  _handleCultivarTyping = e => {
    this.cultivar = /** @type {CustomChangeEvent<HTMLInputElement>} */ (
      e
    ).target.value;
  };

  /**
   * @param {Event} e
   */
  _handleCultivarChange = e => {
    this.cultivar = /** @type {CustomChangeEvent<HTMLInputElement>} */ (
      e
    ).target.value;
  };

  _handleAddPlantClick = () => {
    this.addPlant();
  };
  async getPlantInfoList() {
    this.searching = true;
    try {
      let plantList = await this.plantInfoApi.GetAllPlantsAvailable();
      if (plantList) {
        this.plantList = plantList.map(x => x.name);
      }
    } catch (e) {
      console.error(e);
      this.error = true;
    }
    this.searching = false;
  }
  /**
   * @returns {TableItemResults}
   */
  tableResult() {
    /**
     * @type {Array<TableRow>}
     */
    const items =
      this.plantList?.map(i => {
        /**
  
       * @returns {TableRow}
       */
        /**
         * @type {Array<TableItem>}
         */
        var rowItems = [
          { Label: "Genus", ValueString: i.split("/")[0] },
          { Label: "Cultivar", ValueString: i.split("/")[1] },
          {
            Label: "Link",
            ValueTemplate: `<a href="/plant/${i}">/plant/${i}</a>`,
          },
          {
            Label: "Delete",
            ValueTemplate: `<simple-modal>
              <div class="pt-4">Would you like to delete ${i}?</div>
            </simple-modal>`,
          },
        ];
        return { RowItems: rowItems };
      }) ?? [];
    return { Items: items };
  }
  showPlantList() {
    return `
      <table-results
        noTotal
        noPagination
        searching="${this.searching}"
      >
      </table-results>
    `;
  }
  async addPlant() {
    this.addingPlant = true;
    await this.plantInfoApi.SetPlantInfoDetails({
      Cultivar: this.cultivar,
      Genus: this.genus,
      WhatWhen: [],
    });
    this.addingPlant = false;
    await this.getPlantInfoList();
  }
  render() {
    return `
      <base-component header="Plant info">
        ${this.searching ? Loading() : this.showPlantList()}
      </base-component>
      <base-component header="Add plant info">
        <div class="w-64">
          <custom-input
            label="Genus"
            value="${this.genus}"
          ></custom-input>
          <custom-input
            label="Cultivar"
            value="${this.cultivar}"
          ></custom-input>
          <custom-button
            textOfButton="Add plant info"
            ${this.addingPlant || this.genus == "" || this.cultivar == "" ? "disabled" : ""}
            ${this.addingPlant ? "searching" : ""}
          ></custom-button>
        </div>
      </base-component>
    `;
  }
}

customElements.define(PlantInfoPage.getTagName, PlantInfoPage);
