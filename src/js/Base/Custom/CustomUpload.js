import { SuperElement, html } from "../../Base/SuperElement.js";

export default class CustomUpload extends SuperElement {
  render() {
    return html`<div
      class="${this.draggedOver
        ? "bg-gray-300"
        : "bg-white-1000"} rounded border p-12"
      id="drop-area"
      @drop=${(/** @type {Event} */ e) => this.handleDrop(e)}
      @dragover=${(/** @type {Event} */ e) => this.dragStarted(e)}
      @dragenter=${(/** @type {Event} */ e) => this.dragStarted(e)}
      @dragleave=${(/** @type {Event} */ e) => this.dragEnd(e)}
      @dragend=${(/** @type {Event} */ e) => this.dragEnd(e)}
    >
      <input
        class="hidden"
        type="file"
        id="file"
        @change=${(/** @type {Event} */ e) => this.handleChange(e)}
      />
      <label for="file">
        <span class="font-bold hover_text-green-400">Chose file</span>
        <span> or Drag</span>
      </label>
    </div>`;
  }
  /**
   * @param {Event} e
   */
  dragEnd(e) {
    e.preventDefault();
    e.stopPropagation();
    this.draggedOver = false;
    this.requestUpdate();
  }
  /**
   * @param {Event} e
   */
  dragStarted(e) {
    e.preventDefault();
    e.stopPropagation();
    this.draggedOver = true;
    this.requestUpdate();
  }
  /**
   * @param {any} e
   */
  handleDrop(e) {
    this.dragEnd(e);
    this.filePush(e.dataTransfer.files[0]);
  }
  /**
   * @param {any} e
   */
  handleChange(e) {
    this.filePush(e.target.files[0]);
  }
  /**
   * @param {any} file
   */
  filePush(file) {
    this.dispatchEvent(
      new CustomEvent("file-upload", {
        detail: {
          file: file,
        },
      })
    );
  }
}

customElements.define("custom-upload", CustomUpload);
