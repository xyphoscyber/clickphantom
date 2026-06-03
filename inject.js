(function() {
  'use strict';

  const injectedFlag = Symbol.for('__clickphantom_injected_v1');
  if (window[injectedFlag]) return;
  window[injectedFlag] = true;

  const CONFIG = {
    events: ['contextmenu', 'selectstart', 'dragstart', 'copy', 'cut', 'paste',
             'mousedown', 'mouseup', 'keydown', 'keypress', 'keyup',
             'beforecopy', 'beforecut', 'beforepaste', 'beforeprint', 'afterprint',
             'auxclick', 'click'],
    fullUnlockEvents: ['mousedown', 'mouseup', 'keydown', 'keypress', 'keyup', 'auxclick', 'click']
  };

  let settings = { active: true, fullUnlock: false };

  // Helpers
  function isProtectedEvent(type) {
    if (!settings.active) return false;
    if (!CONFIG.events.includes(type)) return false;
    if (CONFIG.fullUnlockEvents.includes(type) && !settings.fullUnlock) return false;
    return true;
  }

  function makeNative(fn, name) {
    try {
      fn.toString = function() { return 'function ' + name + '() { [native code] }'; };
    } catch(e) {}
  }

  // Store originals
  const origPreventDefault = Event.prototype.preventDefault;
  const origStopPropagation = Event.prototype.stopPropagation;
  const origStopImmediatePropagation = Event.prototype.stopImmediatePropagation;
  const origAddEventListener = EventTarget.prototype.addEventListener;
  const origRemoveEventListener = EventTarget.prototype.removeEventListener;
  const origReturnValue = Object.getOwnPropertyDescriptor(Event.prototype, 'returnValue');

  // Override preventDefault
  Event.prototype.preventDefault = function() {
    if (isProtectedEvent(this.type)) {
      return;
    }
    return origPreventDefault.call(this);
  };
  makeNative(Event.prototype.preventDefault, 'preventDefault');

  // Override stopPropagation
  Event.prototype.stopPropagation = function() {
    if (isProtectedEvent(this.type)) {
      return;
    }
    return origStopPropagation.call(this);
  };
  makeNative(Event.prototype.stopPropagation, 'stopPropagation');

  // Override stopImmediatePropagation
  Event.prototype.stopImmediatePropagation = function() {
    if (isProtectedEvent(this.type)) {
      return;
    }
    return origStopImmediatePropagation.call(this);
  };
  makeNative(Event.prototype.stopImmediatePropagation, 'stopImmediatePropagation');

  // Override returnValue setter
  if (origReturnValue && origReturnValue.set) {
    Object.defineProperty(Event.prototype, 'returnValue', {
      get: function() {
        return origReturnValue.get ? origReturnValue.get.call(this) : undefined;
      },
      set: function(value) {
        if (isProtectedEvent(this.type) && value === false) {
          return;
        }
        return origReturnValue.set.call(this, value);
      }
    });
  }

  // Wrap addEventListener
  EventTarget.prototype.addEventListener = function(type, listener, options) {
    if (!listener || typeof listener !== 'function' || !isProtectedEvent(type)) {
      return origAddEventListener.call(this, type, listener, options);
    }

    const wrapped = function(event) {
      return listener.call(this, event);
    };

    if (!listener.__cpMap) listener.__cpMap = new WeakMap ? new WeakMap() : new Map();
    listener.__cpMap.set(type, wrapped);

    return origAddEventListener.call(this, type, wrapped, options);
  };
  makeNative(EventTarget.prototype.addEventListener, 'addEventListener');

  // Wrap removeEventListener
  EventTarget.prototype.removeEventListener = function(type, listener, options) {
    if (!listener || !listener.__cpMap || !listener.__cpMap.has(type) || !isProtectedEvent(type)) {
      return origRemoveEventListener.call(this, type, listener, options);
    }
    const wrapped = listener.__cpMap.get(type);
    return origRemoveEventListener.call(this, type, wrapped, options);
  };
  makeNative(EventTarget.prototype.removeEventListener, 'removeEventListener');

  // Clean on* handlers
  function cleanOnHandlers() {
    if (!settings.active) return;
    const props = ['oncontextmenu', 'onselectstart', 'ondragstart', 'oncopy', 'oncut', 'onpaste'];
    if (settings.fullUnlock) {
      props.push('onmousedown', 'onmouseup', 'onkeydown', 'onkeypress', 'onkeyup', 'onclick', 'onauxclick');
    }
    const targets = [window, document, document.body, document.documentElement].filter(Boolean);
    props.forEach(function(prop) {
      targets.forEach(function(target) {
        try {
          if (typeof target[prop] === 'function') {
            target[prop] = null;
          }
        } catch(e) {}
      });
    });
  }

  // Inject CSS
  function injectCSS() {
    if (!settings.active) {
      const existing = document.getElementById('__clickphantom-css');
      if (existing) existing.remove();
      return;
    }
    if (document.getElementById('__clickphantom-css')) return;
    if (!document.documentElement) return;

    const style = document.createElement('style');
    style.id = '__clickphantom-css';
    style.textContent = [
      '*, *::before, *::after {',
      '  -webkit-user-select: auto !important;',
      '  -moz-user-select: auto !important;',
      '  -ms-user-select: auto !important;',
      '  user-select: auto !important;',
      '  -webkit-touch-callout: default !important;',
      '}',
      'img, video, canvas, svg, a, button, input, textarea, select {',
      '  -webkit-user-drag: auto !important;',
      '  pointer-events: auto !important;',
      '}',
      '[style*="pointer-events: none"], [style*="pointer-events:none"] {',
      '  pointer-events: auto !important;',
      '}',
      '[style*="user-select: none"], [style*="user-select:none"] {',
      '  user-select: auto !important;',
      '}'
    ].join('\n');
    document.documentElement.appendChild(style);
  }

  // Patch shadow DOM
  function patchShadowRoot(shadowRoot) {
    if (!shadowRoot || shadowRoot.__cpPatched) return;
    shadowRoot.__cpPatched = true;
    if (!settings.active) return;
    const style = document.createElement('style');
    style.textContent = '* { -webkit-user-select: auto !important; user-select: auto !important; }';
    try {
      shadowRoot.appendChild(style);
    } catch(e) {}
  }

  // Main init
  function init() {
    cleanOnHandlers();
    injectCSS();

    setInterval(function() {
      cleanOnHandlers();
      injectCSS();
    }, 1500);

    if (window.MutationObserver) {
      const observer = new MutationObserver(function(mutations) {
        let needsCSS = false;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === 'childList') {
            for (let j = 0; j < m.addedNodes.length; j++) {
              const node = m.addedNodes[j];
              if (node.nodeType === 1) {
                if (node.shadowRoot) patchShadowRoot(node.shadowRoot);
                needsCSS = true;
              }
            }
          }
        }
        if (needsCSS) injectCSS();
      });
      if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true });
      }
    }

    // Patch existing shadow roots
    setTimeout(function() {
      const all = document.querySelectorAll('*');
      for (let i = 0; i < all.length; i++) {
        if (all[i].shadowRoot) patchShadowRoot(all[i].shadowRoot);
      }
    }, 1000);
  }

  // Listen for settings updates from content script
  window.addEventListener('message', function(e) {
    if (e.data && e.data.source === 'clickphantom' && e.data.action === 'updateSettings') {
      settings = { active: true, fullUnlock: false };
      if (e.data.settings) {
        if (typeof e.data.settings.active === 'boolean') settings.active = e.data.settings.active;
        if (typeof e.data.settings.fullUnlock === 'boolean') settings.fullUnlock = e.data.settings.fullUnlock;
      }
      cleanOnHandlers();
      injectCSS();
    }
  });

  if (document.readyState === 'loading' || !document.documentElement) {
    if (document.addEventListener) {
      document.addEventListener('DOMContentLoaded', init);
    }
  } else {
    init();
  }
})();