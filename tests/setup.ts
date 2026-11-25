import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver = ResizeObserverMock;

Element.prototype.scrollIntoView = vi.fn();

Element.prototype.hasPointerCapture = vi.fn(() => false);
Element.prototype.setPointerCapture = vi.fn();
Element.prototype.releasePointerCapture = vi.fn();

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
// crypto.randomUUID() is used for idempotency keys; make sure the test environment has it.
if (typeof globalThis.crypto === "undefined" || typeof globalThis.crypto.randomUUID !== "function") {
  let counter = 0;
  const randomUUID = () => `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;
  Object.defineProperty(globalThis, "crypto", {
    value: Object.assign(Object.create(globalThis.crypto ?? null), { randomUUID }),
    configurable: true,
  });
}
