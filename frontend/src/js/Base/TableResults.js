import "./BaseComponent.js";
import "./Custom/CustomSelect.js";

const DoubleLeftArrow = () =>
  `<svg viewBox="0 0 15 16" class="fill-gray-500">
    <path
      d="M6.7 8.4l6.8 6.8.9-.9-6.2-6.4 6.3-6.3-.9-.9-6.9 6.8c-.1.1-.2.3-.2.4 0 .2.1.4.2.5z"
    />
    <path
      d="M.7 8.4l6.8 6.8.9-.9-6.2-6.4 6.3-6.3-1-.9L.7 7.5c-.1.1-.2.3-.2.4 0 .2.1.4.2.5z"
    />
  </svg>`;
import Loading from "./Loading.js";
import { IsNotNull } from "../Service/NullHelper.js";
import { SuperBaseHTMLElement } from "./SuperBaseHTMLElement.js";
const LeftArrow = () =>
  `<svg viewBox="0 0 10 16" class="fill-gray-500">
    <path
      d="M0.7,8.4l6.8,6.8l0.9-0.9L2.2,7.9l6.3-6.3L7.5,0.7L0.7,7.5C0.6,7.6,0.5,7.8,0.5,7.9C0.5,8.1,0.6,8.3,0.7,8.4z"
    />
  </svg>`;
export default class TableResults extends SuperBaseHTMLElement {
  static get properties() {
    return {
      id: { type: String },
      noTotal: { type: Boolean },
      noPagination: { type: Boolean },
      results: { type: Object },
      searching: { type: Boolean },
      error: { type: Boolean },
      footerStrong: { type: Boolean },
      nonLabelColumnsRightAligned: { type: Boolean },
    };
  }

  static StatusNone = 0;
  static StatusDisabled = 1;
  static StatusError = 2;
  static StatusPositive = 3;

  constructor() {
    super();
    /**
     * @type {TableItemResults}
     */
    this.results = { Items: [], TotalCount: 0, Offset: 0, Limit: 0 };
    this.noTotal = false;
    this.noPagination = false;
    this.searching = false;
    this.error = false;
    this.footerStrong = false;
    this.nonLabelColumnsRightAligned = false;
    this.id = this.id || "";
  }
  /**
   * @param {Number} enumStatus
   * @returns {string}
   */
  getStyle(enumStatus) {
    //Special cases
    switch (enumStatus) {
      case TableResults.StatusDisabled:
        return "line-through bg-gray-300 md:h-8";
      case TableResults.StatusError:
        return "line-through bg-red-300 md:h-8";
      case TableResults.StatusPositive:
        return "line-through bg-red-300 md:h-8";
      case TableResults.StatusNone:
        return "";
      default:
        return "";
    }
  }
  ShortenTextAndGetMaxValues() {
    /**
     * @type {number[]}
     */
    let columnWidth = [];
    this.results?.Items.forEach(row => {
      row.RowItems.forEach((column, columnIndex) => {
        // shorten strings to the right size
        if (column.ValueString != null && column.MaxSize != null)
          if (column.ValueString.length > column.MaxSize)
            column.ValueString = this.ShortenText(
              column.ValueString,
              column.MaxSize
            );
        let biggest =
          column.ValueString != null ? column.ValueString.length : 0;
        columnWidth[columnIndex] =
          biggest < columnWidth[columnIndex]
            ? columnWidth[columnIndex]
            : biggest;
        if (column.MinSize != null && columnWidth[columnIndex] < column.MinSize)
          // override it, for big sizes
          columnWidth[columnIndex] = column.MinSize;
        if (column.Label.length > columnWidth[columnIndex])
          columnWidth[columnIndex] = column.Label.length;
      });
    });
    return columnWidth;
  }
  getGrid() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const columnWidths = this.ShortenTextAndGetMaxValues();
    const grid = this.results?.Items.map((row, rowNumber) => {
      // eg {name:"daniel", id:123}// row 0
      const someStyle =
        row.RowIndication == null ? "" : this.getStyle(row.RowIndication);
      const styleStrong =
        this.footerStrong &&
        this.results?.Items.length &&
        rowNumber == this.results?.Items.length - 1
          ? "md:font-bold"
          : "";
      const col = row.RowItems.map((column, columnIndex) => {
        // remove the style
        const label = column.Label;
        let value = "-"; // nice to start with
        if (column.ValueString != null) {
          value = column.ValueString;
          if (
            column.MaxSize != null &&
            column.ValueString.length > column.MaxSize
          ) {
            this.ShortenText(value, column.MaxSize);
          }
        }
        if (column.ValueTemplate != null) value = column.ValueTemplate;
        const extraId = column.Label
          // replace space or . with _
          .replace(/ |\./g, "_")
          // remove opening and closing brackets
          .replace(/\(|\)/g, "")
          // percent sign should be typed
          .replace(/%/g, "percent")
          // per mille should be typed
          .replace(/‰/g, "per_mille");
        let extraCss = "";
        if (row.RowItems.length === columnIndex + 1)
          extraCss = "md:border-r md:rounded-r-lg";
        if (columnIndex === 0) extraCss = " md:border-l md:rounded-l-lg";
        // setting min-pix to chars*8.5 (since some chars are a tiny bit bigger then 8px)
        let rowId = `${keyId}_${extraId}_${rowNumber}_Row`;
        //ignore the media query error, this had to be done this way
        return `
          <style>
            @media (min-width: 768px) {
              .${rowId} {
                width: ${columnWidths[columnIndex] * 8 + 16}px;
                min-width: ${columnWidths[columnIndex] * 8 + 16}px;
              }
            }
          </style>
          <div
            class="${rowId} print:max-w-auto-important md:flex md:flex-grow md:flex-col print:flex print:flex-grow print:flex-col grid grid-cols-2"
          >
            <div
              id="${keyId}_${extraId}_${rowNumber}_Header"
              class="${rowNumber === 0 ? "" : "md:hidden"} ${
                this.nonLabelColumnsRightAligned && columnIndex > 0
                  ? "text-right"
                  : ""
              } ${extraCss} md:whitespace-nowrap h-10 border-t border-b border-gray-500 bg-gray-100 p-1 font-semibold"
            >
              ${label}
            </div>
            <div
              class="${someStyle} ${styleStrong} ${
                this.nonLabelColumnsRightAligned && columnIndex > 0
                  ? "text-right"
                  : ""
              } md:whitespace-nowrap p-1"
              id="${keyId}_${extraId}_${rowNumber}_Value"
              title="${IsNotNull(column.Title) ? (column.Title ?? "") : ""}"
            >
              ${value}
            </div>
          </div>
        `;
      }).join("");
      return `<div
        class="print:no-wrap md:flex md:flex-nowrap md:pb-0 print:flex print:pb-0 grid grid-cols-1 pb-8"
      >
        ${col}
      </div>`;
    }).join("");
    return `${grid}`;
  }

  isNotReady() {
    let inner = null;
    if (this.searching) return Loading();
    if (this.error) inner = `<div class="text-lg">Error!</div>`;
    if (
      !this.searching &&
      (this.results?.Items === undefined || this.results?.Items?.length === 0)
    )
      inner = `<div class="text-lg">No results found</div>`;
    if (inner) return `<div class="flex justify-center">${inner}</div>`;
  }
  /**
   * @param {string} value
   * @param {number} length
   */
  ShortenText(value, length) {
    return value.length > length
      ? `${value.substring(0, length - 3)}...`
      : value;
  }
  search() {
    if (this.results.Offset ?? 0 < 0) this.results.Offset = 0;
    this.dispatchEvent(
      new CustomEvent("search", {
        detail: { Offset: this.results.Offset, Limit: this.results.Limit },
        composed: true,
        bubbles: true,
      })
    );
  }

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const select = this.shadowRoot?.getElementById(`${keyId}_TotalLimit`);
    const bigBackBtn = this.shadowRoot?.getElementById(
      `${keyId}_BigBack_Button`
    );
    const oneBackBtn = this.shadowRoot?.getElementById(
      `${keyId}_OneBack_Button`
    );
    const oneForwardBtn = this.shadowRoot?.getElementById(
      `${keyId}_OneForward_Button`
    );
    const bigForwardBtn = this.shadowRoot?.getElementById(
      `${keyId}_BigForward_Button`
    );

    if (select) {
      // Set select values
      /** @type {any} */ (select).selectValues = [
        { Label: 10, Value: 10 },
        { Label: 25, Value: 25 },
        { Label: 50, Value: 50 },
      ];
      select.addEventListener("change", this._handleLimitChange);
    }
    if (bigBackBtn) {
      bigBackBtn.addEventListener("click", this._handleBigBackClick);
    }
    if (oneBackBtn) {
      oneBackBtn.addEventListener("click", this._handleOneBackClick);
    }
    if (oneForwardBtn) {
      oneForwardBtn.addEventListener("click", this._handleOneForwardClick);
    }
    if (bigForwardBtn) {
      bigForwardBtn.addEventListener("click", this._handleBigForwardClick);
    }
  }

  _cleanupEventListeners() {
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    const select = this.shadowRoot?.getElementById(`${keyId}_TotalLimit`);
    const bigBackBtn = this.shadowRoot?.getElementById(
      `${keyId}_BigBack_Button`
    );
    const oneBackBtn = this.shadowRoot?.getElementById(
      `${keyId}_OneBack_Button`
    );
    const oneForwardBtn = this.shadowRoot?.getElementById(
      `${keyId}_OneForward_Button`
    );
    const bigForwardBtn = this.shadowRoot?.getElementById(
      `${keyId}_BigForward_Button`
    );

    if (select) {
      select.removeEventListener("change", this._handleLimitChange);
    }
    if (bigBackBtn) {
      bigBackBtn.removeEventListener("click", this._handleBigBackClick);
    }
    if (oneBackBtn) {
      oneBackBtn.removeEventListener("click", this._handleOneBackClick);
    }
    if (oneForwardBtn) {
      oneForwardBtn.removeEventListener("click", this._handleOneForwardClick);
    }
    if (bigForwardBtn) {
      bigForwardBtn.removeEventListener("click", this._handleBigForwardClick);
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
  _handleLimitChange = e => {
    this.results.Limit = Number(
      /** @type {CustomChangeEvent<HTMLInputElement>} */ (e).target.value
    );
    this.results.Offset = 0;
    this.search();
  };

  _handleBigBackClick = () => {
    let limit = this.results.Limit ?? 0;
    let offset = this.results.Offset ?? 0;
    let total = this.results.TotalCount ?? 0;
    let currentPage = Math.round(offset / limit + 1);
    let totalPages = Math.ceil(total / limit);
    let bigStep = Math.ceil(totalPages / 10);

    this.dispatchEvent(new CustomEvent("backward-event"));
    this.results.Offset = (currentPage - bigStep - 2) * limit;
    this.search();
  };

  _handleOneBackClick = () => {
    let limit = this.results.Limit ?? 0;
    let offset = this.results.Offset ?? 0;
    let currentPage = Math.round(offset / limit + 1);

    this.dispatchEvent(new CustomEvent("backward-event"));
    this.results.Offset = (currentPage - 2) * limit;
    this.search();
  };

  _handleOneForwardClick = () => {
    let limit = this.results.Limit ?? 0;
    let offset = this.results.Offset ?? 0;
    let currentPage = Math.round(offset / limit + 1);

    this.dispatchEvent(new CustomEvent("forward-event"));
    this.results.Offset = currentPage * limit;
    this.search();
  };

  _handleBigForwardClick = () => {
    let limit = this.results.Limit ?? 0;
    let offset = this.results.Offset ?? 0;
    let total = this.results.TotalCount ?? 0;
    let currentPage = Math.round(offset / limit + 1);
    let totalPages = Math.ceil(total / limit);
    let bigStep = Math.ceil(totalPages / 10);

    this.dispatchEvent(new CustomEvent("forward-event"));
    this.results.Offset = (currentPage + bigStep) * limit;
    this.search();
  };

  render() {
    // Safety check - ensure results is initialized
    if (!this.results) {
      this.results = { Items: [], TotalCount: 0, Offset: 0, Limit: 25 };
    }

    const keyId = this.id.replace(/( |\(|\))/g, "_");
    //tailwind-add: border-l rounded-l-lg border-r rounded-r-lg
    const minHeight = `min-h-${(40 / 16) * 4 * (this.results.Limit ?? 100)}`;
    return `
      <div class="relative pb-8">
        <div class="text-left">
          <h3>
            ${
              !this.noTotal
                ? `Total:
                    <span class="text-blue-700" id="${keyId}_Total">
                      (${this.results.TotalCount ?? 0})
                    </span>`
                : ""
            }
          </h3>
          ${
            !this.noPagination
              ? `<div class="pb-3">
                  Show
                  <div class="inline-block w-12">
                    <custom-select
                      id="${keyId}_TotalLimit"
                      doNotShowDefaultText
                      value="${this.results?.Limit?.toString() ?? ""}"
                      defaultText=""
                    ></custom-select>
                  </div>
                  results
                </div>`
              : ""
          }
        </div>
        <div class=" overflow-x-auto font-barlow  ${minHeight}">
          ${this.isNotReady() ?? `<div class="">${this.getGrid()}</div>`}
          </div>
          ${!this.noPagination ? this.getForwardBackwardButtons() : ""}
        </div>
      </div>
    `;
  }
  getForwardBackwardButtons() {
    let limit = this.results.Limit ?? 0;
    let total = this.results.TotalCount ?? 0;
    let offset = this.results.Offset ?? 0;
    if (total === 0) return ""; // if total is zero we don't need to show the steps

    // 310/50+1 would be 7.2, but we want 7 but 390/50+1 is 8.8 but we want 9
    let currentPage = Math.round(offset / limit + 1);

    // 328/50 would be 6.5, but we want to show 7 pages total
    var totalPages = Math.ceil(total / limit);

    // could be floor or ceil, we chose ceil just to really make it jump
    let bigStep = Math.ceil(totalPages / 10);
    const keyId = this.id.replace(/( |\(|\))/g, "_");
    return `<div class="bottom--4 absolute right-0">
      <button
        id="${keyId}_BigBack_Button"
        class="${currentPage <= bigStep ? "hidden" : ""} rounded border p-2"
        aria-label="Big step"
      >
        <div class="w-3">${DoubleLeftArrow()}</div>
      </button>
      <button
        id="${keyId}_OneBack_Button"
        class="${currentPage <= 1 ? "hidden" : ""} rounded border p-2"
        aria-label="Step"
      >
        <div class="w-2">${LeftArrow()}</div>
      </button>
      <span id="${keyId}_PaginaNummerLabel">
        ${currentPage} of ${totalPages}
      </span>
      <button
        id="${keyId}_OneForward_Button"
        class="${currentPage === totalPages ? "hidden" : ""} rounded border p-2"
        aria-label="Step"
      >
        <!-- rotating so it will be right arrow-->
        <div class="w-2 rotate-180 transform">${LeftArrow()}</div>
      </button>
      <button
        id="${keyId}_BigForward_Button"
        class="${currentPage + bigStep >= totalPages ? "hidden" : ""} rounded border p-2"
        aria-label="Big step"
      >
        <!-- rotating so it will be right arrow-->
        <div class="w-3 rotate-180 transform">${DoubleLeftArrow()}</div>
      </button>
    </div>`;
  }
}

customElements.define("table-results", TableResults);
