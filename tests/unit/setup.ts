import "@testing-library/jest-dom/vitest";

if (typeof window !== "undefined") {
  // jsdom lacks a few APIs recharts/radix may touch in component tests
  if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  }

  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.ResizeObserver =
    window.ResizeObserver ?? (ResizeObserverMock as unknown as typeof ResizeObserver);
}
