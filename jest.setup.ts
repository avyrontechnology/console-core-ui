import "@testing-library/jest-dom";

// Polyfill Web fetch primitives for next/server tests under jsdom
if (typeof globalThis.TextEncoder === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { TextEncoder, TextDecoder } = require("util");
  globalThis.TextEncoder = TextEncoder;
  globalThis.TextDecoder = TextDecoder;
}

if (typeof globalThis.ReadableStream === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ReadableStream, WritableStream, TransformStream } = require("stream/web");
  globalThis.ReadableStream = ReadableStream;
  globalThis.WritableStream = WritableStream;
  globalThis.TransformStream = TransformStream;
}

if (typeof globalThis.MessageChannel === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { MessageChannel, MessagePort } = require("worker_threads");
  globalThis.MessageChannel = MessageChannel;
  globalThis.MessagePort = MessagePort;
}

if (typeof globalThis.Request === "undefined") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const undici = require("undici");
  globalThis.Request = undici.Request;
  globalThis.Response = undici.Response;
  globalThis.Headers = undici.Headers;
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// Default test env (per-test overrides via process.env + jest.resetModules).
process.env.NEXT_PUBLIC_CONSOLE_BASE_URL ??= "http://localhost:8000";
