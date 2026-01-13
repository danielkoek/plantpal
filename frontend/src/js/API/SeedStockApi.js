/**
 * SeedStock API service
 * Interacts with the seedstock backend endpoints
 */
import AuthenticatedApiBase from "./AuthenticatedApiBase.js";
import AuthManager from "./AuthManager.js";

export default class SeedStockApi extends AuthenticatedApiBase {
  constructor() {
    super();
    this.authManager = new AuthManager();
  }

  /**
   * Get all seed stock with optional filters
   * @async
   * @param {Object} [options] - Query options
   * @param {string} [options.category] - Filter by category
   * @param {string} [options.search] - Search term
   * @param {number} [options.limit] - Results per page
   * @param {number} [options.offset] - Pagination offset
   * @param {string} [options.sortBy] - Sort field
   * @param {string} [options.sortOrder] - Sort direction
   * @returns {Promise<SeedStockListResponse>}
   */
  async getAll(options = {}) {
    const params = new URLSearchParams();

    if (options.category) params.append("category", options.category);
    if (options.search) params.append("search", options.search);
    if (options.limit) params.append("limit", options.limit.toString());
    if (options.offset) params.append("offset", options.offset.toString());
    if (options.sortBy) params.append("sortBy", options.sortBy);
    if (options.sortOrder) params.append("sortOrder", options.sortOrder);

    const url = `/api/seedstock?${params.toString()}`;

    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }

  /**
   * Get single seed stock entry by ID
   * @async
   * @param {number} id - Seed stock ID
   * @returns {Promise<SeedStockResponse>}
   */
  async getById(id) {
    const url = `/api/seedstock/${id}`;

    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }

  /**
   * Get all categories
   * @async
   * @returns {Promise<{success: boolean, categories: Array<{category: string, count: number}>}>}
   */
  async getCategories() {
    const url = "/api/seedstock/categories";

    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }

  /**
   * Search seed stock
   * @async
   * @param {string} query - Search query
   * @returns {Promise<SeedStockListResponse>}
   */
  async search(query) {
    const params = new URLSearchParams();
    params.append("q", query);

    const url = `/api/seedstock/search?${params.toString()}`;

    return this.authManager.isLoggedIn()
      ? await this.Get(url)
      : await this.GetWithHeaders(url, {});
  }

  /**
   * Create new seed stock entry
   * @async
   * @param {SeedStockCreate} data - Seed stock data
   * @returns {Promise<SeedStockResponse>}
   */
  async create(data) {
    const url = "/api/seedstock";
    return await this.Post(url, data);
  }
}
