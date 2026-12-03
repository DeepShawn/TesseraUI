import { afterEach, expect, test, vi } from "vitest";
import { flat, quiet } from "../src/internal/lens";
import { onBackdropChange } from "../src/internal/refraction";

afterEach(() => {
  delete document.documentElement.dataset.transparency;
  vi.restoreAllMocks();
});

test("native reduce transparency wins over a local refraction opt-in and restores it", () => {
  const glass = document.createElement("div");
  glass.dataset.glisseRefraction = "on";
  expect(flat(glass)).toBe(false);
  document.documentElement.dataset.transparency = "reduce";
  expect(flat(glass)).toBe(true);
  expect(quiet()).toBe(true);
  delete document.documentElement.dataset.transparency;
  expect(flat(glass)).toBe(false);
});

test("native changes notify existing refraction observers without a material change", async () => {
  const change = vi.fn();
  const stop = onBackdropChange(change);
  try {
    document.documentElement.dataset.transparency = "reduce";
    await vi.waitFor(() => expect(change).toHaveBeenCalled());
    change.mockClear();
    delete document.documentElement.dataset.transparency;
    await vi.waitFor(() => expect(change).toHaveBeenCalled());
  } finally {
    stop();
  }
});
