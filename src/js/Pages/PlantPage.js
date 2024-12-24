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
      <base-component
        background="loulou"
        textColor="equator"
        header="Plant info for ${this.cultivar}"
      >
        <div class="text-equator grid grid-cols-2">
          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              1. Sowing
            </h3>
            <div class="grid grid-cols-2">
              <div>
                <h6 class="text-equator">Indoor</h6>
                <div class="font-semibold">Feb - Mar</div>
              </div>
              <div>
                <h6 class="text-equator">Outdoor</h6>
                <div class="font-semibold">Apr - Jun</div>
              </div>
            </div>
          </div>
          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              2. Timing
            </h3>
            <div
              class="border-equator grid grid-cols-2 gap-2 border-b-4 border-dotted"
            >
              <div class="border-equator flex border-r-4 border-dotted p-2">
                <div>
                  <svg
                    class="fill-equator h-12 w-12"
                    xmlns="http://www.w3.org/2000/svg"
                    enable-background="new 0 0 24 24"
                    height="24"
                    viewBox="0 0 24 24"
                    width="24"
                  >
                    <g><path d="M0,0h24v24H0V0z" fill="none" /></g>
                    <g>
                      <path
                        d="M11.99,2C6.47,2,2,6.48,2,12s4.47,10,9.99,10C17.52,22,22,17.52,22,12S17.52,2,11.99,2z M15.29,16.71L11,12.41V7h2v4.59 l3.71,3.71L15.29,16.71z"
                      />
                    </g>
                  </svg>
                </div>
                <div class="pl-2">
                  <h6 class="text-equator">Germination</h6>
                  <div class="font-semibold">7 - 14 days</div>
                </div>
              </div>
              <div class="p-2">
                <h6 class="text-equator">Harvesting</h6>
                <div class="font-semibold">70 - 100 days</div>
              </div>
            </div>
          </div>
          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              3. Spacing
            </h3>
            <div class="grid grid-cols-2">
              <div>
                <h6 class="text-equator">When sowing</h6>
                <div class="font-semibold">10cm</div>
              </div>
              <div>
                <h6 class="text-equator">When thinning</h6>
                <div class="font-semibold">45cm</div>
              </div>
            </div>
          </div>

          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              4. Growing
            </h3>
            <div
              class="border-equator grid grid-cols-2 gap-2 border-b-4 border-dotted"
            >
              <div class="border-equator border-r-4 border-dotted p-2">
                <h6 class="text-equator">Sunlight</h6>
                <div class="font-semibold">Full sun</div>
              </div>
              <div>
                <h6 class="text-equator">Watering</h6>
                <div class="font-semibold">Average</div>
              </div>
              <div
                class="border-equator border-r-4 border-t-4 border-dotted p-2"
              >
                <h6 class="text-equator">Soil</h6>
                <div class="font-semibold">Well-drained, most soil</div>
              </div>
              <div class="border-equator border-t-4 border-dotted p-2">
                <h6 class="text-equator">Feeding</h6>
                <div class="font-semibold">Light feeder</div>
              </div>
            </div>
          </div>
          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              5. Caring
            </h3>
            <div class="">
              <div>
                <h6 class="text-equator">Expert tip</h6>
                <p class="text-equator font-semibold">
                  As your sunflower grows taller than you. you will need to
                  support the stem by placing a cane near it and light
                  connecting it to the plant with string
                </p>
              </div>
            </div>
          </div>
          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              6. Supporting
            </h3>
            <div
              class="border-equator grid grid-cols-2 gap-2 border-b-4 border-dotted"
            >
              <div class="border-equator border-r-4 border-dotted p-2">
                <h6 class="text-equator">Pollination</h6>
                <div class="font-semibold">
                  Attracts bees, butterflies and bumblebees
                </div>
              </div>
              <div class="p-2">
                <h6 class="text-equator">Pests</h6>
                <div class="font-semibold">
                  Ladybirds will prevent aphids attacks
                </div>
              </div>
            </div>
          </div>

          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              7. Harvesting
            </h3>
            <div class="grid grid-cols-2">
              <div>
                <h6 class="text-equator">When sowing</h6>
                <div class="font-semibold">10cm</div>
              </div>
              <div>
                <h6 class="text-equator">When thinning</h6>
                <div class="font-semibold">45cm</div>
              </div>
            </div>
          </div>
          <div class="p-2">
            <h3
              class="text-equator border-equator border-spacing-3 border-b-4 border-dotted pb-2"
            >
              7. Eating
            </h3>
            <div class="">
              <div>
                <h6 class="text-equator">Medical properties</h6>
                <div class="font-semibold">
                  Sunflower roots heal snake and spider bites
                </div>
              </div>
              <div>
                <h6 class="text-equator">How to eat</h6>
                <div class="font-semibold">
                  Add the petals to a green salad for a colour and a slightly
                  nutty flavour. Blanch the green buds before tossing them in
                  garlic butter. as a snack, the kernels inside the seeds can be
                  eaten raw or toasted.
                </div>
              </div>
            </div>
          </div>
        </div>
      </base-component>
    `;
  }
}

customElements.define(PlantPage.getTagName, PlantPage);
