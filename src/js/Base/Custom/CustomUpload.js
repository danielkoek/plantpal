import { SuperElement, html } from "../../Base/SuperElement.js";

export default class CustomUpload extends SuperElement {
  static getTagName = "custom-upload";

  render() {
    return html`<div
      class="${this.draggedOver
        ? "bg-gray-300"
        : "bg-white-1000"} rounded border p-12"
      id="drop-area"
      @drop=${e => this.handleDrop(e)}
      @dragover=${e => this.dragStarted(e)}
      @dragenter=${e => this.dragStarted(e)}
      @dragleave=${e => this.dragEnd(e)}
      @dragend=${e => this.dragEnd(e)}
    >
      <input
        class="hidden"
        type="file"
        id="file"
        @change=${e => this.handleChange(e)}
      />
      <label for="file">
        <span class="font-bold hover_text-green-400">Chose file</span>
        <span> or Drag</span>
      </label>
    </div>`;
  }
  dragEnd(e) {
    e.preventDefault();
    e.stopPropagation();
    this.draggedOver = false;
    this.requestUpdate();
  }
  dragStarted(e) {
    e.preventDefault();
    e.stopPropagation();
    this.draggedOver = true;
    this.requestUpdate();
  }
  handleDrop(e) {
    this.dragEnd(e);
    this.filePush(e.dataTransfer.files[0]);
  }
  handleChange(e) {
    this.filePush(e.target.files[0]);
  }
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

customElements.define(CustomUpload.getTagName, CustomUpload);
