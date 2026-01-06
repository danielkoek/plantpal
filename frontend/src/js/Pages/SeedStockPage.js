import { BaseComponent } from "../Base/BaseComponent.js";

/**
 * Seed Stock Management Page
 * Displays and manages seed stock inventory
 */
export class SeedStockPage extends BaseComponent {
  constructor() {
    super();
    this.seedStock = [];
    this.categories = [];
    this.selectedCategory = null;
    this.searchQuery = "";
    this.currentPage = 0;
    this.pageSize = 20;
    this.totalItems = 0;
  }

  async connectedCallback() {
    await this.loadCategories();
    await this.loadSeedStock();
    this.render();
    this.attachEventListeners();
  }

  async loadCategories() {
    try {
      const response = await fetch("/api/seedstock/categories");
      const data = await response.json();
      if (data.success) {
        this.categories = data.categories;
      }
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  }

  async loadSeedStock() {
    try {
      const params = new URLSearchParams({
        limit: this.pageSize,
        offset: this.currentPage * this.pageSize,
      });

      if (this.selectedCategory) {
        params.append("category", this.selectedCategory);
      }

      if (this.searchQuery) {
        params.append("search", this.searchQuery);
      }

      const response = await fetch(`/api/seedstock?${params}`);
      const data = await response.json();

      if (data.success) {
        this.seedStock = data.data;
        this.totalItems = data.total;
        this.render();
      }
    } catch (error) {
      console.error("Failed to load seed stock:", error);
    }
  }

  render() {
    this.innerHTML = `
      <div class="seed-stock-page">
        <header class="page-header">
          <h1>Seed Stock</h1>
          <button id="add-seed-btn" class="btn-primary">+ Add New Seed</button>
        </header>

        <div class="filters">
          <div class="search-box">
            <input 
              type="text" 
              id="search-input" 
              placeholder="Search seeds..." 
              value="${this.searchQuery}"
            />
          </div>

          <div class="category-filter">
            <label>Category:</label>
            <select id="category-filter">
              <option value="">All Categories</option>
              ${this.categories
                .map(
                  cat => `
                <option value="${cat.category}" ${this.selectedCategory === cat.category ? "selected" : ""}>
                  ${cat.category} (${cat.count})
                </option>
              `
                )
                .join("")}
            </select>
          </div>

          <div class="view-toggles">
            <button id="sowing-now-btn" class="btn-secondary">🌱 Sow This Month</button>
            <button id="export-btn" class="btn-secondary">📥 Export</button>
          </div>
        </div>

        <div class="seed-stock-grid">
          ${this.seedStock.length === 0 ? '<p class="no-results">No seeds found</p>' : ""}
          ${this.seedStock.map(seed => this.renderSeedCard(seed)).join("")}
        </div>

        ${this.renderPagination()}
      </div>
    `;
  }

  renderSeedCard(seed) {
    const imageUrl = seed.image_key
      ? `/api/seedstock/${seed.id}/image`
      : "/images/placeholder-seed.png";

    return `
      <div class="seed-card" data-id="${seed.id}">
        <div class="seed-image">
          <img src="${imageUrl}" alt="${seed.name}" loading="lazy" />
        </div>
        <div class="seed-info">
          <span class="seed-category">${seed.category || "Uncategorized"}</span>
          <h3 class="seed-name">${seed.name}</h3>
          ${seed.variety ? `<p class="seed-variety">${seed.variety}</p>` : ""}
          ${
            seed.sow_start || seed.sow_end
              ? `
            <p class="seed-sowing">
              🌱 Sow: ${seed.sow_start || "?"} - ${seed.sow_end || "?"}
            </p>
          `
              : ""
          }
          ${seed.source ? `<p class="seed-source">📦 ${seed.source}</p>` : ""}
          ${seed.notes ? `<p class="seed-notes">${seed.notes}</p>` : ""}
        </div>
        <div class="seed-actions">
          <button class="btn-edit" data-id="${seed.id}">✏️ Edit</button>
          <button class="btn-delete" data-id="${seed.id}">🗑️ Delete</button>
        </div>
      </div>
    `;
  }

  renderPagination() {
    const totalPages = Math.ceil(this.totalItems / this.pageSize);
    if (totalPages <= 1) return "";

    const pages = [];
    for (let i = 0; i < totalPages; i++) {
      pages.push(`
        <button 
          class="page-btn ${i === this.currentPage ? "active" : ""}" 
          data-page="${i}"
        >
          ${i + 1}
        </button>
      `);
    }

    return `
      <div class="pagination">
        <button id="prev-page" ${this.currentPage === 0 ? "disabled" : ""}>Previous</button>
        ${pages.join("")}
        <button id="next-page" ${this.currentPage >= totalPages - 1 ? "disabled" : ""}>Next</button>
      </div>
    `;
  }

  attachEventListeners() {
    // Search
    const searchInput = this.querySelector("#search-input");
    if (searchInput) {
      searchInput.addEventListener("input", e => {
        this.searchQuery = e.target.value;
        this.currentPage = 0;
        this.debounce(() => this.loadSeedStock(), 300);
      });
    }

    // Category filter
    const categoryFilter = this.querySelector("#category-filter");
    if (categoryFilter) {
      categoryFilter.addEventListener("change", e => {
        this.selectedCategory = e.target.value || null;
        this.currentPage = 0;
        this.loadSeedStock();
      });
    }

    // Add seed button
    const addBtn = this.querySelector("#add-seed-btn");
    if (addBtn) {
      addBtn.addEventListener("click", () => this.showAddSeedModal());
    }

    // Sowing now button
    const sowingBtn = this.querySelector("#sowing-now-btn");
    if (sowingBtn) {
      sowingBtn.addEventListener("click", () => this.showSowingNow());
    }

    // Export button
    const exportBtn = this.querySelector("#export-btn");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => this.exportData());
    }

    // Edit buttons
    this.querySelectorAll(".btn-edit").forEach(btn => {
      btn.addEventListener("click", e => {
        const id = e.target.dataset.id;
        this.showEditSeedModal(id);
      });
    });

    // Delete buttons
    this.querySelectorAll(".btn-delete").forEach(btn => {
      btn.addEventListener("click", e => {
        const id = e.target.dataset.id;
        this.deleteSeed(id);
      });
    });

    // Pagination
    this.querySelectorAll(".page-btn").forEach(btn => {
      btn.addEventListener("click", e => {
        this.currentPage = parseInt(e.target.dataset.page);
        this.loadSeedStock();
      });
    });

    const prevBtn = this.querySelector("#prev-page");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (this.currentPage > 0) {
          this.currentPage--;
          this.loadSeedStock();
        }
      });
    }

    const nextBtn = this.querySelector("#next-page");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const totalPages = Math.ceil(this.totalItems / this.pageSize);
        if (this.currentPage < totalPages - 1) {
          this.currentPage++;
          this.loadSeedStock();
        }
      });
    }
  }

  debounce(func, wait) {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(func, wait);
  }

  async showSowingNow() {
    try {
      const response = await fetch("/api/seedstock/sowing-now");
      const data = await response.json();

      if (data.success) {
        this.seedStock = data.results;
        this.totalItems = data.count;
        this.currentPage = 0;
        this.render();
        this.attachEventListeners();
      }
    } catch (error) {
      console.error("Failed to load sowing schedule:", error);
    }
  }

  async exportData() {
    try {
      const response = await fetch("/api/seedstock/export");
      const data = await response.json();

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `seedstock-export-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export data:", error);
    }
  }

  showAddSeedModal() {
    // TODO: Implement modal for adding new seed
    console.log("Add seed modal - to be implemented");
  }

  showEditSeedModal(id) {
    // TODO: Implement modal for editing seed
    console.log("Edit seed modal for ID:", id);
  }

  async deleteSeed(id) {
    if (!confirm("Are you sure you want to delete this seed?")) {
      return;
    }

    try {
      const response = await fetch(`/api/seedstock/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (data.success) {
        this.loadSeedStock();
      } else {
        alert("Failed to delete seed: " + data.error);
      }
    } catch (error) {
      console.error("Failed to delete seed:", error);
      alert("Failed to delete seed");
    }
  }
}

customElements.define("seed-stock-page", SeedStockPage);
