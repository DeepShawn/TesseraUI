/**
 * Observe the native accessibility snapshot without losing changes during IPC.
 * Subscribe before reading; a newer notification or refresh wins over an older
 * response. Focus/visibility are recovery paths, not substitutes for native events.
 */
export function observeSystemAppearance({ read, subscribe, onChange, onError = () => {}, windowTarget = window, documentTarget = document }) {
  let stopped = false;
  let revision = 0;
  let unlisten;
  const release = (stop) => {
    try { Promise.resolve(stop()).catch(onError); } catch (error) { onError(error); }
  };

  const apply = (appearance) => {
    if (!appearance || typeof appearance.reduceTransparency !== 'boolean' || typeof appearance.dynamicType !== 'boolean') {
      throw new TypeError('Invalid system appearance snapshot');
    }
    onChange(appearance);
  };

  const refresh = async () => {
    if (stopped) return;
    const request = ++revision;
    try {
      const appearance = await read();
      if (!stopped && request === revision) apply(appearance);
    } catch (error) {
      if (!stopped && request === revision) onError(error);
    }
  };
  const changed = (appearance) => {
    if (stopped) return;
    // Invalid events must not discard a valid snapshot that is still in flight.
    try { apply(appearance); ++revision; } catch (error) { onError(error); }
  };
  const visible = () => { if (!documentTarget.hidden) void refresh(); };

  const ready = (async () => {
    try {
      const stop = await subscribe(changed);
      if (stopped) { release(stop); return; }
      unlisten = stop;
    } catch (error) {
      if (!stopped) onError(error);
    }
    if (stopped) return;
    windowTarget.addEventListener('focus', refresh);
    windowTarget.addEventListener('pageshow', visible);
    documentTarget.addEventListener('visibilitychange', visible);
    await refresh();
  })();

  return {
    ready,
    stop() {
      if (stopped) return;
      stopped = true;
      ++revision;
      if (unlisten) release(unlisten);
      windowTarget.removeEventListener('focus', refresh);
      windowTarget.removeEventListener('pageshow', visible);
      documentTarget.removeEventListener('visibilitychange', visible);
    },
  };
}
