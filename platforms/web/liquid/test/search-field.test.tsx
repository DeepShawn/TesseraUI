import { fireEvent, render, screen } from "./utils";
import { expect, test, vi } from "vitest";

import { SearchField } from "../src";

test("reports typing", async () => {
  const onValueChange = vi.fn();
  await render(<SearchField aria-label="Search docs" onValueChange={onValueChange} />);
  await fireEvent.input(screen.getByRole("searchbox", { name: "Search docs" }), { target: { value: "glass" } });
  expect(onValueChange).toHaveBeenLastCalledWith("glass");
});

test("clears and keeps focus", async () => {
  await render(<SearchField aria-label="Search docs" defaultValue="glass" />);
  const input = screen.getByRole("searchbox") as HTMLInputElement;

  await fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(input.value).toBe("");
  expect(document.activeElement).toBe(input);
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
});

test("hides the clear button while disabled", async () => {
  await render(<SearchField aria-label="Search docs" value="glass" disabled />);
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
});

test("takes a custom icon", async () => {
  await render(<SearchField aria-label="Search docs" icon={<svg data-testid="custom" />} />);
  expect(screen.getByTestId("custom")).toBeTruthy();
});
