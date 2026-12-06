// Every unit test gets an in-memory IndexedDB, so Dexie runs for real without a browser.
import 'fake-indexeddb/auto'

// jsdom lacks ResizeObserver, which Vuetify components use.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
