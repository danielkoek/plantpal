import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/BaseComponent.js";
import PlantInfoApi from "../API/PlantInfoApi.js";
import Loading from "../Base/Loading.js";
import "../Base/Custom/CustomInput.js";
import "../Base/Custom/CustomButton.js";
import "../Base/SimpleModal.js";
import DeniedIcon from "../SVG/DeniedIcon.js";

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
  showPlantList() {
    return html`<ul>
      ${this.plantList?.map(
        s =>
          html`<li class="flex">
            <a href="/plant/${s}">${s}</a>
            <simple-modal
              .customButton=${html`<div class="h-6 w-6 p-1">
                ${DeniedIcon()}
              </div>`}
            >
              <div class="pt-4">
                Gebruik uw Google, LinkedIn of Microsoft account om in te loggen
                bij de MineralenManager.nl<br />Klik op 1 van de onderstaande
                knoppen om in te loggen.
              </div>
            </simple-modal>
          </li>`
      )}
    </ul> `;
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
