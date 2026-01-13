/**
 * SeedStock Model
 * Represents a seed stock entry with validation and data structure
 */
export class SeedStock {
  /**
   * @param {Object} data - Seed stock data
   * @param {number} [data.id] - Unique identifier
   * @param {string} data.category - Category (e.g., 'Vegetable', 'Herb', 'Flower')
   * @param {string} data.name - Plant name
   * @param {string} [data.variety] - Variety or cultivar
   * @param {string} [data.source] - Where seeds were acquired
   * @param {string} [data.source_url] - URL to source
   * @param {string} [data.sow_by] - Best before date for sowing
   * @param {string} [data.sow_start] - Start of sowing period
   * @param {string} [data.sow_end] - End of sowing period
   * @param {string} [data.image_key] - R2 image key
   * @param {string} [data.notes] - Additional notes
   * @param {string} [data.created_at] - Creation timestamp
   * @param {string} [data.updated_at] - Last update timestamp
   */
  constructor(data = {}) {
    this.id = data.id || null;
    this.category = data.category || null;
    this.name = data.name || null;
    this.variety = data.variety || null;
    this.source = data.source || null;
    this.source_url = data.source_url || null;
    this.sow_by = data.sow_by || null;
    this.sow_start = data.sow_start || null;
    this.sow_end = data.sow_end || null;
    this.image_key = data.image_key || null;
    this.notes = data.notes || null;
    this.created_at = data.created_at || null;
    this.updated_at = data.updated_at || null;
  }

  /**
   * Validate required fields
   * @returns {{valid: boolean, errors: string[]}}
   */
  validate() {
    const errors = [];

    if (!this.category || this.category.trim().length === 0) {
      errors.push("Category is required");
    }

    if (!this.name || this.name.trim().length === 0) {
      errors.push("Name is required");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Convert to plain object for database storage
   * @returns {Object}
   */
  toJSON() {
    return {
      id: this.id,
      category: this.category,
      name: this.name,
      variety: this.variety,
      source: this.source,
      source_url: this.source_url,
      sow_by: this.sow_by,
      sow_start: this.sow_start,
      sow_end: this.sow_end,
      image_key: this.image_key,
      notes: this.notes,
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  }

  /**
   * Create SeedStock instance from database row
   * @param {Object} row - Database row
   * @returns {SeedStock}
   */
  static fromRow(row) {
    return new SeedStock(row);
  }
}
