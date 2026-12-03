// The mock implements Tauri's real event/invoke protocol. It does not emulate
// NSWorkspace, UIKit, or Dynamic Type; those require the device validation guide.
module.exports = function mockNativeAppearance(options = {}) {
  window.isTauri = true;
  const callbacks = new Map();
  const listeners = new Map();
  let nextId = 0;
  const state = window.__appearanceTest = {
    appearance: { reduceTransparency: true, dynamicType: true, ...options.appearance },
    preferences: { design: 'tessera', theme: 'light', shape: null, material: 'liquid-glass', ...options.preferences },
    failRead: !!options.failRead,
    holdRead: !!options.holdRead,
    pending: [],
    reads: 0,
    emit(appearance) {
      state.appearance = { ...state.appearance, ...appearance };
      for (const [id, listener] of listeners) {
        if (listener.event === 'system-appearance-changed') {
          callbacks.get(listener.handler)({ event: listener.event, id, payload: { ...state.appearance } });
        }
      }
    },
  };
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
    unregisterListener(_event, id) { listeners.delete(id); },
  };
  window.__TAURI_INTERNALS__ = {
    transformCallback(callback) { const id = ++nextId; callbacks.set(id, callback); return id; },
    async invoke(command, args) {
      if (command === 'plugin:event|listen') { const id = ++nextId; listeners.set(id, args); return id; }
      if (command === 'plugin:event|unlisten') { listeners.delete(args.eventId); return; }
      if (command === 'system_appearance') {
        ++state.reads;
        if (state.failRead) throw new Error('Simulated native read failure');
        const value = { ...state.appearance };
        if (state.holdRead) return new Promise((resolve) => state.pending.push(() => resolve(value)));
        return value;
      }
      if (command === 'load_preferences') return { ...state.preferences };
      if (command === 'save_preferences') { state.preferences = { ...args.preferences }; return state.preferences; }
      if (command === 'app_info') return { name: 'TesseraUI', version: 'test', os: 'ios', arch: 'aarch64', family: 'unix', tauri: 'test' };
      throw new Error(`Unexpected Tauri command: ${command}`);
    },
  };
};
