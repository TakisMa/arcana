// Every unit test gets an in-memory IndexedDB, so Dexie runs for real without a browser.
import 'fake-indexeddb/auto'
import { Blob as NodeBlob, File as NodeFile } from 'node:buffer'

// jsdom's Blob can't be structured-cloned, so fake-indexeddb would store it as {}. Node's Blob can, as browsers' can.
globalThis.Blob = NodeBlob as unknown as typeof Blob
globalThis.File = NodeFile as unknown as typeof File

// jsdom lacks ResizeObserver, which Vuetify components use.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
