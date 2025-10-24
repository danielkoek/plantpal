# CSS Injection System - TailwindPlus Inspired

This implementation brings the sophisticated CSS injection system from TailwindPlus Elements to your LitElement-based components.

## How It Works

### 1. **Automatic Tailwind Injection**

```javascript
// Every SuperElement automatically gets Tailwind CSS injected
class MyComponent extends SuperElement {
  render() {
    return html`<div class="bg-blue-500 p-4">Tailwind works!</div>`;
  }
}
```

### 2. **Shared CSSStyleSheet Performance**

- **Single stylesheet** created with `replaceSync(tailwind.cssText)`
- **Shared across all components** via `adoptedStyleSheets`
- **No duplication** - one stylesheet in memory

### 3. **Automatic Shadow DOM Integration**

```javascript
// Patches LitElement.createRenderRoot to auto-inject styles
LitElement.prototype.createRenderRoot = function () {
  const shadowRoot = originalCreateRenderRoot.call(this);
  if (this instanceof SuperElement) {
    styleInjector.injectIntoShadowRoot(shadowRoot);
  }
  return shadowRoot;
};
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
import { SuperElement, html } from "./Base/SuperElement.js";

class MyComponent extends SuperElement {
  render() {
    // Tailwind classes work automatically!
    return html`
      <div class="rounded-xl bg-white p-6 shadow-lg">
        <h1 class="text-2xl font-bold text-gray-900">Hello World!</h1>
      </div>
    `;
  }
}
```

### Adding Component-Specific Styles

```javascript
class StyledComponent extends SuperElement {
  constructor() {
    super();

    // Add custom styles using replaceSync
    this.addStyles(`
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
    `);
  }

  render() {
    return html` <button class="custom-button">Styled Button</button> `;
  }
}
```

## Architecture

### StyleInjector Class

```javascript
class StyleInjector {
  // Singleton pattern for shared stylesheet
  getSharedStyleSheet() { ... }

  // Inject into any shadow root
  injectIntoShadowRoot(root) { ... }

  // Patch LitElement for automatic injection
  patchLitElement() { ... }
}
```

### SuperElement Enhancement

```javascript
export class SuperElement extends LitElement {
  constructor() {
    super();
    styleInjector.patchLitElement(); // Ensure patching
  }

  createRenderRoot() {
    const shadowRoot = super.createRenderRoot();
    styleInjector.injectIntoShadowRoot(shadowRoot); // Double-ensure
    return shadowRoot;
  }

  addStyles(css) {
    // Utility for component-specific styles
  }
}
```

## Comparison with TailwindPlus Elements

| Feature               | TailwindPlus               | Our Implementation          |
| --------------------- | -------------------------- | --------------------------- |
| **Shared Stylesheet** | ✅ CSSStyleSheet singleton | ✅ CSSStyleSheet singleton  |
| **replaceSync Usage** | ✅ For popover polyfill    | ✅ For Tailwind injection   |
| **Auto Shadow DOM**   | ✅ Patches attachShadow    | ✅ Patches createRenderRoot |
| **Fallback Strategy** | ✅ Style elements          | ✅ Style elements           |
| **Performance**       | ✅ No duplication          | ✅ No duplication           |

## Browser Support

- **Chrome 73+**: Full CSSStyleSheet support
- **Firefox 101+**: Full support
- **Safari 16.4+**: Full support
- **Older browsers**: Automatic fallback to style elements

## Migration from Old System

### Before (Manual Styles)

```javascript
static get styles() {
  return [tailwind, css`
    .custom { color: red; }
  `];
}
```

### After (Automatic Injection)

```javascript
constructor() {
  super(); // Tailwind automatically injected!
  this.addStyles('.custom { color: red; }'); // Component styles
}
```

This system eliminates the need for manual style management while providing the performance benefits of modern CSS APIs with graceful fallbacks for older browsers.
