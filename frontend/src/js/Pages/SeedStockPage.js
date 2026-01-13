import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
import "../Base/BaseComponent.js";
import SeedStockApi from "../API/SeedStockApi.js";
import Loading from "../Base/Loading.js";

/**
 * Seed Stock Management Page
 * Displays and manages seed stock inventory
 */
export default class SeedStockPage extends SuperBaseHTMLElement {
  static get properties() {
    return {
      searching: { type: Boolean },
      error: { type: Boolean },
      categories: { type: Array },
      seedsByCategory: { type: Object },
      selectedCategory: { type: String },
    };
  }

  static getTagName = "seed-stock-page";

  constructor() {
    super();
    this.searching = true;
    this.error = false;
    this.categories = [];
    this.seedsByCategory = {};
    this.selectedCategory = null;
    this.seedStockApi = new SeedStockApi();
  }

  async connectedCallback() {
    super.connectedCallback();
    await this.loadSeedStock();
  }

  updated(changedProperties) {
    super.updated(changedProperties);
    this.attachCategoryListeners();
  }

  attachCategoryListeners() {
    const buttons =
      this.shadowRoot?.querySelectorAll("[data-category-toggle]") ||
      this.querySelectorAll("[data-category-toggle]");

    console.log("Attaching listeners to", buttons.length, "buttons");

    buttons.forEach(button => {
      button.addEventListener("click", e => {
        e.preventDefault();
        const category = button.getAttribute("data-category-toggle");
        console.log("Button clicked for category:", category);
        this.toggleCategory(category);
      });
    });
  }

  async loadSeedStock() {
    this.searching = true;
    try {
      // Get all categories
      const categoriesResponse = await this.seedStockApi.getCategories();
      if (categoriesResponse?.success && categoriesResponse.categories) {
        // Extract category names from the response
        this.categories = categoriesResponse.categories.map(c => c.category);

        // Initialize seedsByCategory object
        const newSeedsByCategory = {};

        // Load seeds for each category
        for (const category of this.categories) {
          const response = await this.seedStockApi.getAll({
            category,
            sortBy: "name",
            sortOrder: "ASC",
            limit: 1000,
          });
          if (response?.success && response.data) {
            newSeedsByCategory[category] = response.data;
          }
        }

        // Update the reactive property once after all data is loaded
        this.seedsByCategory = newSeedsByCategory;
      }
    } catch (e) {
      console.error("Error loading seed stock:", e);
      this.error = true;
    }
    this.searching = false;

    // Attach event listeners after rendering
    setTimeout(() => this.attachCategoryListeners(), 100);
  }

  toggleCategory(category) {
    console.log(
      "Toggling category:",
      category,
      "Current:",
      this.selectedCategory
    );
    this.selectedCategory =
      this.selectedCategory === category ? null : category;
    console.log("New selectedCategory:", this.selectedCategory);
    this.requestUpdate();

    // Re-attach listeners after update
    setTimeout(() => this.attachCategoryListeners(), 100);
  }

  renderSeedItem(seed) {
    const displayName = seed.variety
      ? `${seed.name} - ${seed.variety}`
      : seed.name;

    const sowPeriod =
      seed.sow_start && seed.sow_end
        ? `${seed.sow_start} - ${seed.sow_end}`
        : seed.sow_by || "";

    return `
      <a 
        href="/seeds/${seed.id}" 
        class="block p-3 transition-colors border-b border-equator hover:bg-opacity-80"
      >
        <div class="flex items-center justify-between">
          <div class="flex-1">
            <div class="font-semibold text-equator">${displayName}</div>
            ${
              sowPeriod
                ? `
              <div class="text-sm opacity-75 text-equator">
                Sow: ${sowPeriod}
              </div>
            `
                : ""
            }
          </div>
          <div class="text-equator">→</div>
        </div>
      </a>
    `;
  }

  renderCategory(category) {
    const seeds = this.seedsByCategory[category] || [];
    const isExpanded = this.selectedCategory === category;

    return `
      <div class="border-b border-equator">
        <button 
          class="flex items-center justify-between w-full p-4 text-left transition-colors cursor-pointer hover:bg-opacity-80"
          data-category-toggle="${category}"
        >
          <div class="flex items-center gap-3">
            <span class="text-equator transition-transform ${isExpanded ? "rotate-90" : ""}">▶</span>
            <span class="text-lg font-semibold text-equator">${category}</span>
          </div>
          <span class="px-3 py-1 text-sm border rounded-full text-equator border-equator">
            ${seeds.length}
          </span>
        </button>
        ${
          isExpanded
            ? `
          <div class="bg-opacity-10 bg-equator">
            ${seeds.map(seed => this.renderSeedItem(seed)).join("")}
          </div>
        `
            : ""
        }
      </div>
    `;
  }

  renderSeedList() {
    if (this.error) {
      return `
        <div class="p-8 text-center text-equator">
          <p>Error loading seed stock. Please try again later.</p>
        </div>
      `;
    }

    if (this.categories?.length === 0) {
      return `
        <div class="p-8 text-center text-equator">
          <p>No seed stock available.</p>
        </div>
      `;
    }

    return `
      <div class="max-w-4xl mx-auto">
        ${this.categories?.map(category => this.renderCategory(category)).join("")}
      </div>
    `;
  }

  render() {
    return `
      <base-component 
        background="loulou" 
        textColor="equator" 
        header="Seeds"
      >
        ${this.searching ? Loading() : this.renderSeedList()}
      </base-component>
    `;
  }
}

customElements.define(SeedStockPage.getTagName, SeedStockPage);
