import { SuperBaseHTMLElement } from "../Base/SuperBaseHTMLElement.js";
import "../Base/BaseComponent.js";
import SeedStockApi from "../API/SeedStockApi.js";
import Loading from "../Base/Loading.js";

/**
 * SeedStockDetailPage - displays detailed information for a single seed stock item
 */
export default class SeedStockDetailPage extends SuperBaseHTMLElement {
  static get properties() {
    return {
      searching: { type: Boolean },
      error: { type: Boolean },
      seed: { type: Object },
      seedId: { type: Number },
    };
  }

  static getTagName = "seed-stock-detail-page";

  constructor() {
    super();
    this.searching = true;
    this.error = false;
    this.seed = null;
    this.seedId = null;
    this.seedStockApi = new SeedStockApi();
  }

  async connectedCallback() {
    super.connectedCallback();

    // Extract seed ID from URL after super.connectedCallback()
    const match = new RegExp("/seeds/(\\d+)").exec(window.location.pathname);
    if (match) {
      this.seedId = parseInt(match[1]);
    }
    if (this.seedId) {
      await this.loadSeed();
    } else {
      this.error = true;
    }
  }

  async loadSeed() {
    this.searching = true;
    if (!this.seedId) {
      this.error = true;
      this.searching = false;
      return;
    }

    try {
      const response = await this.seedStockApi.getById(this.seedId);
      if (response?.success && response.data) {
        this.seed = response.data;
      } else {
        this.error = true;
      }
    } catch (e) {
      this.error = true;
    }
    this.searching = false;
  }

  renderSeedDetail() {
    if (this.error || !this.seed) {
      return `
        <div class="p-8 text-center text-gray-600">
          <p>Seed not found or error loading details.</p>
          <a href="/seeds" class="inline-block mt-4 underline text-green-600 hover:text-green-700">← Back to Seeds</a>
        </div>
      `;
    }

    const seed = this.seed;
    const displayName = seed.variety
      ? `${seed.name} - ${seed.variety}`
      : seed.name;

    const imageUrl = seed.image_key ? `/api/seedstock/${seed.id}/image` : null;

    const sowPeriod =
      seed.sow_start && seed.sow_end
        ? `${seed.sow_start} - ${seed.sow_end}`
        : seed.sow_by || "Not specified";

    return `
      <div class="max-w-4xl p-4 mx-auto">
        <a href="/seeds" class="inline-block mb-4 text-green-600 hover:text-green-700 hover:underline">← Back to Seeds</a>
        
        <div class="grid grid-cols-1 gap-6 mt-4 md:grid-cols-2">
          ${
            imageUrl
              ? `
            <div class="flex items-center justify-center p-4 border rounded-lg border-gray-200 bg-gray-50">
              <img 
                src="${imageUrl}" 
                alt="${displayName}" 
                class="h-auto max-w-full rounded-lg shadow-lg"
                style="max-height: 400px;"
              />
            </div>
          `
              : `
            <div class="flex items-center justify-center p-12 border rounded-lg border-gray-200 bg-gray-50">
              <div class="text-center text-gray-400">
                <svg class="w-24 h-24 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <p>No image available</p>
              </div>
            </div>
          `
          }
          
          <div class="space-y-4">
            <div>
              <h2 class="text-2xl font-bold text-gray-900">${displayName}</h2>
              ${
                seed.category
                  ? `
                <span class="inline-block px-3 py-1 mt-2 text-sm border rounded-full text-gray-700 border-gray-300 bg-gray-50">
                  ${seed.category}
                </span>
              `
                  : ""
              }
            </div>

            <div class="pt-4 border-t border-gray-200">
              <h3 class="mb-3 text-lg font-semibold text-gray-900">Planting Information</h3>
              
              <div class="space-y-2">
                <div class="flex justify-between">
                  <span class="text-gray-600">Sow Period:</span>
                  <span class="font-medium text-gray-900">${sowPeriod}</span>
                </div>
                
                ${
                  seed.sow_by
                    ? `
                  <div class="flex justify-between">
                    <span class="text-gray-600">Sow By:</span>
                    <span class="font-medium text-gray-900">${seed.sow_by}</span>
                  </div>
                `
                    : ""
                }
              </div>
            </div>

            ${
              seed.source || seed.source_url
                ? `
              <div class="pt-4 border-t border-gray-200">
                <h3 class="mb-3 text-lg font-semibold text-gray-900">Source</h3>
                ${
                  seed.source
                    ? `
                  <p class="text-gray-700">${seed.source}</p>
                `
                    : ""
                }
                ${
                  seed.source_url
                    ? `
                  <a 
                    href="${seed.source_url}" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1 mt-1 text-green-600 hover:text-green-700 hover:underline"
                  >
                    Visit source
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                    </svg>
                  </a>
                `
                    : ""
                }
              </div>
            `
                : ""
            }

            ${
              seed.notes
                ? `
              <div class="pt-4 border-t border-gray-200">
                <h3 class="mb-3 text-lg font-semibold text-gray-900">Notes</h3>
                <p class="whitespace-pre-wrap text-gray-700">${seed.notes}</p>
              </div>
            `
                : ""
            }

            <div class="pt-4 text-sm border-t border-gray-200 text-gray-500">
              <div>ID: ${seed.id}</div>
              ${
                seed.created_at
                  ? `
                <div>Added: ${new Date(seed.created_at).toLocaleDateString()}</div>
              `
                  : ""
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  render() {
    return `
      <base-component 
        background="white" 
        textColor="gray-900" 
        header="${this.seed ? (this.seed.variety ? `${this.seed.name} - ${this.seed.variety}` : this.seed.name) : "Seed Details"}"
      >
        ${this.searching ? Loading() : this.renderSeedDetail()}
      </base-component>
    `;
  }
}

customElements.define(SeedStockDetailPage.getTagName, SeedStockDetailPage);
