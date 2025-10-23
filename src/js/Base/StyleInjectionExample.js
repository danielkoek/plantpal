/**
 * Example showing how the new CSS injection system works with pure Web Components
 *
 * This demonstrates the TailwindPlus-inspired approach we implemented:
 * 1. Automatic Tailwind CSS injection via replaceSync
 * 2. Shared CSSStyleSheet for performance
 * 3. Fallback to style elements for older browsers
 * 4. Pure Web Components without Lit dependency
 */

import { SuperBaseHTMLElement } from "./SuperBaseHTMLElement.js";

export default class StyleInjectionExample extends SuperBaseHTMLElement {
  static get properties() {
    return { showExample: { type: Boolean, default: false } };
  }

  constructor() {
    super();

    // Optional: Add component-specific styles using the addStyles method
    this.addComponentStyles();
  }

  addComponentStyles() {
    // Example of adding component-specific styles using replaceSync
    const componentCSS = `
      .custom-component {
        border: 2px solid #10b981;
        border-radius: 8px;
        padding: 1rem;
        background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%);
        margin: 0.5rem 0;
      }
      
      .pulse-animation {
        animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }
      
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      
      .demo-button {
        background: #3b82f6;
        color: white;
        border: none;
        padding: 0.5rem 1rem;
        border-radius: 0.5rem;
        cursor: pointer;
        width: 100%;
        transition: background-color 0.2s;
      }
      
      .demo-button:hover {
        background: #2563eb;
      }
    `;

    // This will use replaceSync if supported, fallback to style element if not
    this.addStyles(componentCSS);
  }

  render() {
    // Using template strings instead of lit-html for pure Web Components
    return `
      <div class="max-w-md p-6 mx-auto bg-white shadow-lg rounded-xl">
        <h2 class="mb-4 text-2xl font-bold text-gray-900">
          Pure Web Components CSS Demo
        </h2>

        <div class="space-y-4">
          <!-- Tailwind classes work automatically thanks to our injection system -->
          <p class="text-gray-600">
            ✅ Tailwind CSS is automatically injected via 
            <code class="px-2 py-1 bg-gray-100 rounded">replaceSync</code>
          </p>

          <!-- Custom component styles -->
          <div class="custom-component">
            <p class="text-sm text-gray-700">
              🎨 Component-specific styles using CSSStyleSheet
            </p>
          </div>

          <!-- Interactive example -->
          <button class="demo-button" data-action="toggle" onclick="console.log('Direct onclick works!')">
            ${this.showExample ? "Hide" : "Show"} Animation Example
          </button>

          ${
            this.showExample
              ? `
            <div class="custom-component pulse-animation">
              <p class="font-medium text-center">
                🌟 Animated with custom CSS!
              </p>
            </div>
          `
              : ""
          }
        </div>

        <div class="mt-6 space-y-1 text-xs text-gray-500">
          <div>
            💡 <strong>Performance:</strong> Shared CSSStyleSheet across all components
          </div>
          <div>
            🔄 <strong>Compatibility:</strong> Falls back to style elements when needed
          </div>
          <div>
            🎯 <strong>Automatic:</strong> No manual style injection required
          </div>
          <div>
            🌐 <strong>Pure:</strong> No Lit dependency, vanilla Web Components
          </div>
        </div>
      </div>
    `;
  }

  connectedCallback() {
    super.connectedCallback();
    this._setupEventListeners();
  }

  disconnectedCallback() {
    this._cleanupEventListeners();
  }

  _setupEventListeners() {
    // Clean up existing listeners first
    this._cleanupEventListeners();

    // Add event listener to shadow root to catch clicks from inside
    if (this.shadowRoot) {
      this._boundHandleClick = this.handleClick.bind(this);
      this.shadowRoot.addEventListener("click", this._boundHandleClick);
    }
  }

  _cleanupEventListeners() {
    if (this.shadowRoot && this._boundHandleClick) {
      this.shadowRoot.removeEventListener("click", this._boundHandleClick);
    }
  }

  // Override the render cycle to ensure event listeners are set up after each render
  _performRender() {
    // Call parent render method
    if (this.shadowRoot) {
      try {
        const content = this.render();
        if (typeof content === "string") {
          this.shadowRoot.innerHTML = content;
        }
        // Re-setup event listeners after DOM update
        this._setupEventListeners();
      } catch (error) {
        console.error("Render error in", this.constructor.name, error);
      }
    }
  }

  /**
   * @param {Event} event
   */
  handleClick(event) {
    console.log("Click event received:", event);
    const target = /** @type {HTMLElement} */ (event.target);
    console.log("Click target:", target, "tagName:", target?.tagName);

    // Handle button clicks using event delegation
    if (target && target.hasAttribute && target.hasAttribute("data-action")) {
      const action = target.getAttribute("data-action");
      console.log("Action found:", action);
      switch (action) {
        case "toggle":
          this.toggleExample();
          break;
      }
    } else {
      console.log("No data-action attribute found on target");
    }
  }

  toggleExample() {
    this.showExample = !this.showExample;
    // The reactive property system will automatically re-render
  }
}

customElements.define("style-injection-example", StyleInjectionExample);
