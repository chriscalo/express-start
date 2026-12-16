import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import clipboardy from "clipboardy";

import defaultExport, { start } from "./index.js";
import { findPort } from "./find-port.js";

// NOTE: tests in this file run one at a time, so they don't fight over ports
// or the clipboard. Each test closes the servers it starts, so the test process
// can exit.

test("Exports start() as a named and a default export", function () {
  assert.equal(typeof start, "function");
  assert.equal(defaultExport, start);
});

test("find-port.js exports findPort()", function () {
  assert.equal(typeof findPort, "function");
});

test("Starts server", async function () {
  const listener = await start(express());
  try {
    const { port } = listener.address();
    assert.equal(typeof port, "number");
  } finally {
    listener.close();
  }
});

test("Starts server with specified port", async function () {
  const startPort = 3000;
  const listener = await start(express(), startPort);
  try {
    const { port } = listener.address();
    assert.equal(typeof port, "number");
    assert.ok(port >= startPort);
  } finally {
    listener.close();
  }
});

test("Copies URL to clipboard in dev", async function () {
  const listener = await start(express());
  try {
    const { port } = listener.address();
    const url = new URL(await clipboardy.read());
    assert.equal(url.hostname, "localhost");
    assert.equal(url.port, String(port));
  } finally {
    listener.close();
  }
});

test("Fails when PORT names a port in use", async function () {
  const busyListener = await start(express(), 4000);
  const { port } = busyListener.address();
  
  process.env.PORT = String(port);
  try {
    await assert.rejects(start(express()), { code: "EADDRINUSE" });
  } finally {
    delete process.env.PORT;
    busyListener.close();
  }
});

test("Doesn't copy URL to clipboard in production", async function () {
  process.env.NODE_ENV = "production";
  await clipboardy.write("foo");
  
  const listener = await start(express());
  try {
    assert.equal(await clipboardy.read(), "foo");
  } finally {
    delete process.env.NODE_ENV;
    listener.close();
  }
});
