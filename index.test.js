const test = require("ava");
const express = require("express");
const clipboardy = require("clipboardy");

const { start } = require("./index");
const { findPort } = require("./find-port");

// NOTE: use `test.serial()` to prevent tests from fighting over the same port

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

test.serial("Fails when the PORT environment variable names a port in use", async (t) => {
  const blocker = express();
  const blocked = await start(blocker, 4000);
  const { port } = blocked.address();
  
  process.env.PORT = String(port);
  try {
    const error = await t.throwsAsync(start(express()));
    t.is(error.code, "EADDRINUSE");
  } finally {
    delete process.env.PORT;
    blocked.close();
  }
});

test.serial("Doesn't copy URL to clipboard in production", async (t) => {
  const server = express();
  
  process.env.NODE_ENV = "production";
  await clipboardy.write("foo");
  
  const listener = await start(server);
  
  t.is(await clipboardy.read(), "foo");
});
