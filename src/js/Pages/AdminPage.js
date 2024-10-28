import { SuperElement, html } from "../Base/SuperElement.js";
import "../Base/TableResults.js";

/**
 * AdminPage
 */
export default class AdminPage extends SuperElement {
  static getTagName = "admin-page";
  constructor() {
    super();

    /**
     * @type {PageableResult<User>}
     */
    this.results = {
      Items: [
        {
          Username: "dkoek",
          FullName: "Daniël Koek",
          Email: "contact@danielkoek.net",
          Roles: ["Admin"],
        },
      ],
    };
    this.saving = false;
  }
  /**
   * @returns {TableItemResults}
   */
  tableResult() {
    /**
     * @type {Array<TableRow>}
     */
    const items =
      this.results?.Items?.map(i => {
        /**
  
       * @returns {TableRow}
       */
        /**
         * @type {Array<TableItem>}
         */
        var rowItems = [
          { Label: "Full Name", ValueString: i.FullName },
          { Label: "Username", ValueString: i.Username },
          { Label: "Email", ValueString: i.Email },
        ];
        return {
          RowItems: rowItems,
        };
      }) ?? [];
    return {
      Items: items,
      TotalCount: this.results?.TotalCount,
      Offset: this.results?.Offset,
      Limit: this.results?.Limit,
    };
  }
  render() {
    return html`<base-component header="Users">
      <table-results
        noTotal
        noPagination
        ?searching="${this.saving}"
        .results="${this.tableResult()}"
      >
      </table-results>
    </base-component>`;
  }
}

customElements.define(AdminPage.getTagName, AdminPage);
