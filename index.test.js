import test from "ava";
import express from "express";
import clipboardy from "clipboardy";

import defaultExport, { start } from "./index.js";
import { findPort } from "./find-port.js";

// NOTE: use `test.serial()` to prevent tests from fighting over the same port

test("Exports start() as a named and a default export", (t) => {
  t.is(typeof start, "function");
  t.is(defaultExport, start);
});

test("find-port.js exports findPort()", (t) => {
  t.is(typeof findPort, "function");
});

test.serial("Starts server", async (t) => {
  const server = express();
  
  const listener = await start(server);
  const { port } = listener.address();
  
  t.is(typeof port, "number");
});

test.serial("Starts server with specified port", async (t) => {
  const server = express();
  const startPort = 3000;
  
  const listener = await start(server, startPort);
  const { port } = listener.address();
  
  t.is(typeof port, "number");
  t.truthy(port >= startPort);
});

test.serial("Copies URL to clipboard in dev", async (t) => {
  const server = express();
  
  const listener = await start(server);
  const { port } = listener.address();
  
  const clipboardEntry = await clipboardy.read();
  const url = new URL(clipboardEntry);
  
  t.is(url.hostname, "localhost");
  t.is(url.port, String(port));
});

test.serial("Fails when PORT names a port in use", async (t) => {
  const busyListener = await start(express(), 4000);
  const { port } = busyListener.address();
  
  process.env.PORT = String(port);
  try {
    const error = await t.throwsAsync(start(express()));
    const expected = "EADDRINUSE";
    const actual = error.code;
    t.is(actual, expected);
  } finally {
    delete process.env.PORT;
    busyListener.close();
  }
});

test.serial("Doesn't copy URL to clipboard in production", async (t) => {
  const server = express();
  
  process.env.NODE_ENV = "production";
  await clipboardy.write("foo");
  
  const listener = await start(server);
  
  t.is(await clipboardy.read(), "foo");
});
