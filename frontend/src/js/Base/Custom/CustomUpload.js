import { SuperBaseHTMLElement } from "../SuperBaseHTMLElement.js";

export default class CustomUpload extends SuperBaseHTMLElement {
  static get properties() {
    return {
      draggedOver: { type: Boolean },
    };
  }

  constructor() {
    super();
    this.draggedOver = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    const dropArea = this.shadowRoot?.getElementById("drop-area");
    const fileInput = this.shadowRoot?.getElementById("file");

    if (dropArea) {
      dropArea.addEventListener("drop", this._handleDrop);
      dropArea.addEventListener("dragover", this._handleDragOver);
      dropArea.addEventListener("dragenter", this._handleDragEnter);
      dropArea.addEventListener("dragleave", this._handleDragLeave);
      dropArea.addEventListener("dragend", this._handleDragEnd);
    }

    if (fileInput) {
      fileInput.addEventListener("change", this._handleChange);
    }
  }

  _cleanupEventListeners() {
    const dropArea = this.shadowRoot?.getElementById("drop-area");
    const fileInput = this.shadowRoot?.getElementById("file");

    if (dropArea) {
      dropArea.removeEventListener("drop", this._handleDrop);
      dropArea.removeEventListener("dragover", this._handleDragOver);
      dropArea.removeEventListener("dragenter", this._handleDragEnter);
      dropArea.removeEventListener("dragleave", this._handleDragLeave);
      dropArea.removeEventListener("dragend", this._handleDragEnd);
    }

    if (fileInput) {
      fileInput.removeEventListener("change", this._handleChange);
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
  _handleDrop = e => {
    this.handleDrop(e);
  };

  /**
   * @param {Event} e
   */
  _handleDragOver = e => {
    this.dragStarted(e);
  };

  /**
   * @param {Event} e
   */
  _handleDragEnter = e => {
    this.dragStarted(e);
  };

  /**
   * @param {Event} e
   */
  _handleDragLeave = e => {
    this.dragEnd(e);
  };

  /**
   * @param {Event} e
   */
  _handleDragEnd = e => {
    this.dragEnd(e);
  };

  /**
   * @param {Event} e
   */
  _handleChange = e => {
    this.handleChange(e);
  };

  render() {
    return `<div class="${this.draggedOver ? "bg-gray-300" : "bg-white-1000"} rounded border p-12" id="drop-area"><input class="hidden" type="file" id="file" /><label for="file"><span class="font-bold hover:text-green-400">Chose file</span><span> or Drag</span></label></div>`;
  }

  /**
   * @param {Event} e
   */
  dragEnd(e) {
    e.preventDefault();
    e.stopPropagation();
    this.draggedOver = false;
  }

  /**
   * @param {Event} e
   */
  dragStarted(e) {
    e.preventDefault();
    e.stopPropagation();
    this.draggedOver = true;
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
