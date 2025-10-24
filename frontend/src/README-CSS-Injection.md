# CSS Injection System - Pure Web Components

This implementation provides automatic Tailwind CSS injection for pure Web Components using the SuperBaseHTMLElement base class.

## How It Works

### 1. **Automatic Tailwind Injection**

```javascript
// Every SuperBaseHTMLElement automatically gets Tailwind CSS injected
class MyComponent extends SuperBaseHTMLElement {
  render() {
    return `<div class="p-4 bg-blue-500">Tailwind works!</div>`;
  }
}
```

### 2. **Shared CSSStyleSheet Performance**

- **Single stylesheet** created with `replaceSync(tailwind.cssText)`
- **Shared across all components** via `adoptedStyleSheets`
- **No duplication** - one stylesheet in memory

### 3. **Automatic Shadow DOM Integration**

```javascript
// SuperBaseHTMLElement automatically injects styles in createRenderRoot
createRenderRoot() {
  const shadowRoot = this.attachShadow({ mode: "open" });

  // Inject Tailwind CSS
  if (tailwind?.styleSheet && "adoptedStyleSheets" in Document.prototype) {
    shadowRoot.adoptedStyleSheets = [tailwind.styleSheet];
  }

  return shadowRoot;
}
```

### 4. **Graceful Fallback**

```javascript
// Modern browsers: Use replaceSync + adoptedStyleSheets
shadowRoot.adoptedStyleSheets = [sharedSheet, ...existingSheets];

// Fallback: Create <style> elements
const styleElement = document.createElement("style");
styleElement.textContent = tailwind.cssText;
shadowRoot.prepend(styleElement);
```

## Key Benefits

### 🚀 **Performance**

- **Single CSSStyleSheet** shared across all components
- **No CSS duplication** in memory or DOM
- **Instant style application** with `replaceSync`

### 🔧 **Developer Experience**

- **Zero configuration** - just extend SuperElement
- **Automatic injection** - no manual style management
- **Component-specific styles** via `addStyles()` method

### 🌐 **Browser Compatibility**

- **Modern browsers**: CSSStyleSheet + adoptedStyleSheets
- **Older browsers**: Falls back to `<style>` elements
- **Feature detection** prevents errors

## Usage Examples

### Basic Component

```javascript
import { SuperBaseHTMLElement } from "./Base/SuperBaseHTMLElement.js";

class MyComponent extends SuperBaseHTMLElement {
  render() {
    // Tailwind classes work automatically!
    return `
      <div class="p-6 bg-white shadow-lg rounded-xl">
        <h1 class="text-2xl font-bold text-gray-900">Hello World!</h1>
      </div>
    `;
  }
}
```

### Adding Component-Specific Styles

Component-specific styles are automatically added via the static `styles` getter:

```javascript
class StyledComponent extends SuperBaseHTMLElement {
  static get styles() {
    return `
      .custom-button {
        background: linear-gradient(45deg, #667eea 0%, #764ba2 100%);
        border: none;
        padding: 12px 24px;
        border-radius: 8px;
        color: white;
        transition: transform 0.2s;
      }
      .custom-button:hover {
        transform: translateY(-2px);
      }
    `;
  }

  render() {
    return `<button class="custom-button">Styled Button</button>`;
  }
}
```

## Architecture

### SuperBaseHTMLElement Base Class

```javascript
export class SuperBaseHTMLElement extends HTMLElement {
  createRenderRoot() {
    const shadowRoot = this.attachShadow({ mode: "open" });

    // Inject Tailwind CSS
    if (tailwind?.styleSheet && "adoptedStyleSheets" in Document.prototype) {
      shadowRoot.adoptedStyleSheets = [tailwind.styleSheet];
    }

    // Add component-specific styles
    const componentStyles = this.constructor.styles;
    if (componentStyles) {
      const styleSheet = new CSSStyleSheet();
      styleSheet.replaceSync(componentStyles);
      shadowRoot.adoptedStyleSheets = [
        ...(shadowRoot.adoptedStyleSheets || []),
        styleSheet,
      ];
    }

    return shadowRoot;
  }
}
```

## Comparison with Lit Elements

| Feature               | Lit Elements                  | Pure Web Components (Our Implementation) |
| --------------------- | ----------------------------- | ---------------------------------------- |
| **Shared Stylesheet** | ✅ Manual via static styles   | ✅ CSSStyleSheet singleton               |
| **replaceSync Usage** | ✅ css`` tagged templates     | ✅ For Tailwind injection                |
| **Auto Shadow DOM**   | ✅ Built-in createRenderRoot  | ✅ Custom createRenderRoot               |
| **Fallback Strategy** | ✅ Built-in                   | ✅ Style elements                        |
| **Performance**       | ✅ Optimized                  | ✅ No duplication                        |
| **Bundle Size**       | ❌ ~15KB                      | ✅ ~2KB                                  |
| **Dependencies**      | ❌ Requires Lit library       | ✅ Zero dependencies                     |
| **Template System**   | html`` tagged templates       | Plain template strings                   |
| **Reactivity**        | Built-in property observation | Custom property observation              |

## Browser Support

- **Chrome 73+**: Full CSSStyleSheet support
- **Firefox 101+**: Full support
- **Safari 16.4+**: Full support
- **Older browsers**: Automatic fallback to style elements

## Migration from Lit

### Before (Lit Elements)

```javascript
import { LitElement, html, css } from "lit";

class MyComponent extends LitElement {
  static styles = css`
    .custom {
      color: red;
    }
  `;

  render() {
    return html`<div class="custom">Hello</div>`;
  }
}
```

### After (Pure Web Components)

```javascript
import { SuperBaseHTMLElement } from "./Base/SuperBaseHTMLElement.js";

class MyComponent extends SuperBaseHTMLElement {
  static get styles() {
    return `
      .custom {
        color: red;
      }
    `;
  }

  render() {
    return `<div class="custom">Hello</div>`;
  }
}
```

This system eliminates the need for the Lit library while providing automatic Tailwind CSS injection and optional component-specific styles with modern CSS APIs and graceful fallbacks for older browsers.
