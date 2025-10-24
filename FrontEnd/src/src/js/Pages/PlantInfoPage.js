// @ts-nocheck
import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/BaseComponent.js";
import PlantInfoApi from "../API/PlantInfoApi.js";
import Loading from "../Base/Loading.js";
import "../Base/Custom/CustomInput.js";
import "../Base/Custom/CustomButton.js";
import "../Base/SimpleModal.js";
const DeniedIcon = (fill = "fill-red-500") => html`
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
export default class PlantInfoPage extends SuperElement {
  static getTagName = "plant-info-page";
  constructor() {
    super();
    this.searching = true;
    this.error = false;
    this.addingPlant = false;
    this.genus = this.genus ?? "";
    this.cultivar = this.cultivar ?? "";
    this.plantInfoApi = new PlantInfoApi();
  }
  async connectedCallback() {
    super.connectedCallback();
    await this.getPlantInfoList();
    this.requestUpdate();
  }
  async getPlantInfoList() {
    this.searching = true;
    this.requestUpdate("searching", false);
    try {
      let plantList = await this.plantInfoApi.GetAllPlantsAvailable();
      if (plantList) {
        this.plantList = plantList.map(x => x.name);
      }
    } catch (e) {
      console.error(e);
      this.error = true;
      this.requestUpdate("error", false);
    }
    this.searching = false;
    this.requestUpdate("searching", true);
  }
  /**
   * @returns {TableItemResults}
   */
  tableResult() {
    /**
     * @type {Array<TableRow>}
     */
    const items =
      this.plantList.map(i => {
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
            ValueTemplate: html`<a href="/plant/${i}">/plant/${i}</a>`,
          },
          {
            Label: "Delete",
            ValueTemplate: html`<simple-modal
              .customButton=${html`<div class="h-6 w-6 p-1">
                ${DeniedIcon()}
              </div>`}
            >
              <div class="pt-4">Would you like to delete ${i}?</div>
            </simple-modal>`,
          },
        ];
        return { RowItems: rowItems };
      }) ?? [];
    return { Items: items };
  }
  showPlantList() {
    return html`
      <table-results
        noTotal
        noPagination
        ?searching="${this.searching}"
        .results="${this.tableResult()}"
      >
      </table-results>
    `;
  }
  async addPlant() {
    this.addingPlant = true;
    this.requestUpdate("addingPlant", false);
    await this.plantInfoApi.SetPlantInfoDetails({
      Cultivar: this.cultivar,
      Genus: this.genus,
      WhatWhen: [],
    });
    this.addingPlant = false;
    this.requestUpdate("addingPlant", true);
    await this.getPlantInfoList();
  }
  render() {
    return html`
      <base-component header="Plant info">
        ${this.searching ? Loading() : this.showPlantList()}
      </base-component>
      <base-component header="Add plant info">
        <div class="w-64">
          <custom-input
            label="Genus"
            .value=${this.genus}
            @typing=${
              /**
               * @param {CustomChangeEvent<HTMLInputElement>} e
               */
              e => {
                this.genus = e.target.value;
                this.requestUpdate();
              }
            }
            @change=${
              /**
               * @param {CustomChangeEvent<HTMLInputElement>} e
               */
              e => {
                this.genus = e.target.value;
                this.requestUpdate();
              }
            }
          ></custom-input>
          <custom-input
            label="Cultivar"
            .value=${this.cultivar}
            @typing=${
              /**
               * @param {CustomChangeEvent<HTMLInputElement>} e
               */
              e => {
                this.cultivar = e.target.value;
                this.requestUpdate();
              }
            }
            @change=${
              /**
               * @param {CustomChangeEvent<HTMLInputElement>} e
               */
              e => {
                this.cultivar = e.target.value;
                this.requestUpdate();
              }
            }
          ></custom-input>
          <custom-button
            textOfButton="Add plant info"
            ?disabled=${this.addingPlant ||
            this.genus == "" ||
            this.cultivar == ""}
            @click=${() => this.addPlant()}
            ?searching=${this.addingPlant}
          ></custom-button>
        </div>
      </base-component>
    `;
  }
}

customElements.define(PlantInfoPage.getTagName, PlantInfoPage);
