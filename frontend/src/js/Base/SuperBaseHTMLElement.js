import tailwind from "../../css/tailwind.js";

// Global stylesheet singleton for shared styles
/** @type {CSSStyleSheet | false | null} */
let globalStyleSheet = null;

/**
 * CSS injection system inspired by TailwindPlus Elements
 * Automatically injects shared styles into Shadow DOM roots
 */
class StyleInjector {
  constructor() {
    this.initialized = false;
  }

  /**
   * Get or create the shared CSSStyleSheet with Tailwind styles
   */
  getSharedStyleSheet() {
    if (globalStyleSheet === null) {
      try {
        globalStyleSheet = new CSSStyleSheet();
        // Use replaceSync for immediate application - tailwind is now a plain CSS string
        globalStyleSheet.replaceSync(tailwind);
        // Successfully created shared stylesheet
      } catch {
        // CSSStyleSheet not supported, will use fallback
        globalStyleSheet = false; // Mark as unsupported
      }
    }
    return globalStyleSheet;
  }

  /**
   * Inject styles into a shadow root
   * @param {ShadowRoot} shadowRoot - The shadow root to inject styles into
   */
  injectIntoShadowRoot(shadowRoot) {
    if (!shadowRoot) return;

    const sharedSheet = this.getSharedStyleSheet();

    // Check if this is a ShadowRoot with adoptedStyleSheets support
    if (
      sharedSheet &&
      typeof sharedSheet === "object" &&
      "adoptedStyleSheets" in shadowRoot
    ) {
      shadowRoot.adoptedStyleSheets = [
        sharedSheet,
        ...shadowRoot.adoptedStyleSheets,
      ];
    } else {
      // Fallback: Create style element
      const existingStyle = shadowRoot.querySelector(
        "style[data-plantpal-tailwind]"
      );
      if (!existingStyle) {
        const styleElement = document.createElement("style");
        styleElement.setAttribute("data-plantpal-tailwind", "");
        styleElement.textContent = tailwind;
        shadowRoot.prepend(styleElement);
      }
    }
  }
}

// Global instance
const styleInjector = new StyleInjector();

/**
 * Pure Web Component base class with automatic Tailwind CSS injection
 * Inspired by TailwindPlus Elements but built for vanilla Web Components
 */
export class SuperBaseHTMLElement extends HTMLElement {
  constructor() {
    super();

    // Create shadow root with automatic style injection
    this.attachShadow({ mode: "open" });
    if (this.shadowRoot) {
      styleInjector.injectIntoShadowRoot(this.shadowRoot);
    }

    // Initialize reactive properties system
    this._properties = new Map();
    this._hasConnected = false;

    // Set up initial render
    this._scheduleRender();
  }

  /**
   * Define reactive properties (similar to Lit's static properties)
   * Override this in subclasses
   */
  static get properties() {
    return {};
  }

  /**
   * Called when element is connected to DOM
   */
  connectedCallback() {
    if (!this._hasConnected) {
      this._hasConnected = true;
      this._setupProperties();
    }
    this._scheduleRender();
  }

  /**
   * Set up reactive properties based on static properties definition
   */
  _setupProperties() {
    const props = /** @type {any} */ (this.constructor).properties || {};

    Object.keys(props).forEach(propName => {
      const config = props[propName];

      // Create getter/setter for reactive properties
      Object.defineProperty(this, propName, {
        get() {
          return this._properties.get(propName);
        },
        set(value) {
          const oldValue = this._properties.get(propName);
          this._properties.set(propName, value);

          // Update attribute if reflect is true
          if (config.reflect) {
            if (value === null || value === undefined) {
              this.removeAttribute(propName.toLowerCase());
            } else {
              this.setAttribute(propName.toLowerCase(), String(value));
            }
          }

          // Schedule re-render if value changed
          if (oldValue !== value) {
            this._scheduleRender();
          }
        },
        enumerable: true,
        configurable: true,
      });

      // Initialize from attribute if present
      if (this.hasAttribute(propName.toLowerCase())) {
        const attrValue = this.getAttribute(propName.toLowerCase());
        const convertedValue = this._convertAttributeValue(
          attrValue,
          config.type
        );
        this._properties.set(propName, convertedValue);
      } else if (Object.prototype.hasOwnProperty.call(config, "default")) {
        this._properties.set(propName, config.default);
      }
    });
  }

  /**
   * Convert attribute value to proper type
   * @param {any} value
   * @param {any} type
   */
  _convertAttributeValue(value, type) {
    if (value === null) return null;

    switch (type) {
      case Boolean:
        return value !== null;
      case Number:
        return Number(value);
      case Array:
      case Object:
        try {
          return JSON.parse(value);
        } catch {
          return value;
        }
      default:
        return value;
    }
  }

  /**
   * Handle attribute changes
   * @param {string} name
   * @param {string|null} oldValue
   * @param {string|null} newValue
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    const props = /** @type {any} */ (this.constructor).properties || {};
    const propName = Object.keys(props).find(key => key.toLowerCase() === name);

    if (propName) {
      const config = props[propName];
      const convertedValue = this._convertAttributeValue(newValue, config.type);
      this._properties.set(propName, convertedValue);
      this._scheduleRender();
    }
  }

  /**
   * Get list of attributes to observe
   */
  static get observedAttributes() {
    const props = this.properties || {};
    return Object.keys(props).map(key => key.toLowerCase());
  }

  /**
   * Schedule a render (similar to Lit's update cycle)
   */
  _scheduleRender() {
    if (this._renderScheduled) return;
    this._renderScheduled = true;

    // Use microtask for batching updates
    queueMicrotask(() => {
      this._renderScheduled = false;
      this._performRender();
    });
  }

  /**
   * Perform the actual render
   */
  _performRender() {
    if (!this.shadowRoot) return;

    try {
      const content = this.render();
      if (typeof content === "string") {
        this.shadowRoot.innerHTML = content;
      } else if (/** @type {any} */ (content) instanceof DocumentFragment) {
        this.shadowRoot.replaceChildren(
          /** @type {DocumentFragment} */ (content)
        );
      } else if (/** @type {any} */ (content) instanceof Node) {
        this.shadowRoot.replaceChildren(/** @type {Node} */ (content));
      }
    } catch (error) {
      console.error("Render error in", this.constructor.name, error);
    }
  }

  /**
   * Render method to be overridden by subclasses
   * Should return HTML string, DocumentFragment, or Node
   */
  render() {
    return "";
  }

  /**
   * Utility method to manually inject additional styles
   * @param {string|CSSStyleSheet} additionalStyles - Additional CSS to inject
   */
  addStyles(additionalStyles) {
    if (!this.shadowRoot) return;

    if (
      additionalStyles instanceof CSSStyleSheet &&
      "adoptedStyleSheets" in this.shadowRoot
    ) {
      this.shadowRoot.adoptedStyleSheets = [
        ...this.shadowRoot.adoptedStyleSheets,
        additionalStyles,
      ];
    } else if (typeof additionalStyles === "string") {
      try {
        const styleSheet = new CSSStyleSheet();
        styleSheet.replaceSync(additionalStyles);
        if ("adoptedStyleSheets" in this.shadowRoot) {
          this.shadowRoot.adoptedStyleSheets = [
            ...this.shadowRoot.adoptedStyleSheets,
            styleSheet,
          ];
        } else {
          throw new Error("adoptedStyleSheets not supported");
        }
      } catch {
        // Fallback to style element
        const styleElement = document.createElement("style");
        styleElement.textContent = additionalStyles;
        this.shadowRoot.appendChild(styleElement);
      }
    }
  }

  /**
   * Helper method to create DOM elements with properties
   * @param {string} tagName
   * @param {any} props
   * @param {any[]} children
   */
  createElement(tagName, props = {}, children = []) {
    const element = document.createElement(tagName);

    // Set properties and attributes
    Object.entries(props).forEach(([key, value]) => {
      if (key.startsWith("on") && typeof value === "function") {
        // Event listener
        element.addEventListener(key.substring(2).toLowerCase(), value);
      } else if (key === "className") {
        element.className = value;
      } else if (key === "innerHTML") {
        element.innerHTML = value;
      } else if (key === "textContent") {
        element.textContent = value;
      } else if (typeof value === "boolean") {
        if (value) element.setAttribute(key, "");
      } else {
        element.setAttribute(key, String(value));
      }
    });

    // Add children
    children.forEach(child => {
      if (typeof child === "string") {
        element.appendChild(document.createTextNode(child));
      } else if (child instanceof Node) {
        element.appendChild(child);
      }
    });

    return element;
  }
}

/**
 * Template literal helper for creating HTML (simple alternative to lit-html)
 * @param {any} strings
 * @param {...any} values
 */
export function html(strings, ...values) {
  let result = "";

  for (let i = 0; i < strings.length; i++) {
    result += strings[i];
    if (i < values.length) {
      const value = values[i];
      if (typeof value === "function") {
        // Event handler - we'll need to handle this differently in render
        result += `__EVENT_HANDLER_${i}__`;
      } else if (Array.isArray(value)) {
        result += value.join("");
      } else {
        result += String(value ?? "");
      }
    }
  }

  return result;
}
