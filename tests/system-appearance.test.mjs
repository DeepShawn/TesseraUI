import assert from 'node:assert/strict';
import { test } from 'node:test';
import { observeSystemAppearance } from '../apps/tessera/src/system-appearance.mjs';

const snapshot = (reduceTransparency) => ({ reduceTransparency, dynamicType: true });
const tick = () => new Promise((resolve) => setImmediate(resolve));
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
function setup(options = {}) {
  const values = [], errors = [], calls = [];
  const windowTarget = new EventTarget();
  const documentTarget = new EventTarget();
  documentTarget.hidden = false;
  let changed;
  const observer = observeSystemAppearance({
    read: async () => { calls.push('read'); return snapshot(false); },
    subscribe: async (callback) => { calls.push('subscribe'); changed = callback; return () => calls.push('unlisten'); },
    onChange: (appearance) => values.push(appearance),
    onError: (error) => errors.push(error),
    windowTarget, documentTarget,
    ...options,
  });
  return { ...observer, values, errors, calls, windowTarget, documentTarget, emit: (value) => changed(value) };
}

test('subscribes before initial read and receives changes without focus', async () => {
  const s = setup();
  await s.ready;
  assert.deepEqual(s.calls, ['subscribe', 'read']);
  s.emit(snapshot(true));
  s.emit(snapshot(false));
  assert.deepEqual(s.values, [snapshot(false), snapshot(true), snapshot(false)]);
  s.stop();
});

test('new native event wins over a delayed initial snapshot', async () => {
  const pending = deferred();
  const s = setup({ read: () => pending.promise });
  await tick();
  s.emit(snapshot(true));
  pending.resolve(snapshot(false));
  await s.ready;
  assert.deepEqual(s.values, [snapshot(true)]);
  s.stop();
});

test('latest refresh wins when focus queries finish out of order', async () => {
  const reads = [];
  const s = setup({ read: () => { const request = deferred(); reads.push(request); return request.promise; } });
  await tick();
  reads[0].resolve(snapshot(false));
  await s.ready;
  s.windowTarget.dispatchEvent(new Event('focus'));
  s.windowTarget.dispatchEvent(new Event('focus'));
  reads[2].resolve(snapshot(true));
  await tick();
  reads[1].resolve(snapshot(false));
  await tick();
  assert.deepEqual(s.values, [snapshot(false), snapshot(true)]);
  s.stop();
});

test('refreshes on return to foreground and pageshow, not while hidden', async () => {
  const s = setup();
  await s.ready;
  s.documentTarget.hidden = true;
  s.documentTarget.dispatchEvent(new Event('visibilitychange'));
  assert.equal(s.calls.filter((call) => call === 'read').length, 1);
  s.documentTarget.hidden = false;
  s.documentTarget.dispatchEvent(new Event('visibilitychange'));
  await tick();
  s.windowTarget.dispatchEvent(new Event('pageshow'));
  await tick();
  assert.equal(s.calls.filter((call) => call === 'read').length, 3);
  s.stop();
});

test('read failures and malformed snapshots never clear the last known preference', async () => {
  let broken = false;
  const s = setup({ read: async () => { if (broken) throw new Error('IPC unavailable'); return snapshot(true); } });
  await s.ready;
  broken = true;
  s.windowTarget.dispatchEvent(new Event('focus'));
  await tick();
  s.emit({ reduceTransparency: 'false', dynamicType: true });
  assert.deepEqual(s.values, [snapshot(true)]);
  assert.equal(s.errors.length, 2);
  s.stop();
});

test('subscription failure still permits the initial snapshot and recovery reads', async () => {
  const s = setup({ subscribe: async () => { throw new Error('event unavailable'); } });
  await s.ready;
  assert.deepEqual(s.values, [snapshot(false)]);
  s.windowTarget.dispatchEvent(new Event('focus'));
  await tick();
  assert.equal(s.values.length, 2);
  assert.equal(s.errors.length, 1);
  s.stop();
});

test('malformed event does not invalidate an in-flight valid initial snapshot', async () => {
  const pending = deferred();
  const s = setup({ read: () => pending.promise });
  await tick();
  s.emit({ reduceTransparency: 'false', dynamicType: true });
  pending.resolve(snapshot(false));
  await s.ready;
  assert.deepEqual(s.values, [snapshot(false)]);
  assert.equal(s.errors.length, 1);
  s.stop();
});

test('unmount during registration cleans up the late subscription without reading', async () => {
  const pending = deferred();
  let reads = 0, stops = 0;
  const s = setup({ subscribe: () => pending.promise, read: async () => { ++reads; return snapshot(false); } });
  s.stop();
  pending.resolve(() => ++stops);
  await s.ready;
  assert.equal(stops, 1);
  assert.equal(reads, 0);
  assert.deepEqual(s.values, []);
});

test('stop is idempotent and ignores in-flight responses and late events', async () => {
  const pending = deferred();
  const s = setup({ read: () => pending.promise });
  await tick();
  s.stop();
  s.stop();
  pending.resolve(snapshot(false));
  await s.ready;
  s.emit(snapshot(true));
  s.windowTarget.dispatchEvent(new Event('focus'));
  s.documentTarget.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(s.values, []);
  assert.equal(s.calls.filter((call) => call === 'unlisten').length, 1);
});
