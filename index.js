import { findPort } from "./find-port.js";

export async function start(server, startPort = 8000) {
  const isDev = process.env.NODE_ENV !== "production";
  const PORT = process.env.PORT || await findPort(startPort);
  
  const listener = await new Promise(function (resolve, reject) {
    // Express 5's `app.listen()` calls this callback with an error when the
    // server can't listen, for example when the port is already in use.
    // Otherwise it calls it with `this` set to the listening server.
    server.listen(PORT, function (error) {
      if (error) {
        reject(error);
        return;
      }
      resolve(this);
    });
  });
  
  console.log("");
  
  if (isDev) {
    const { default: clipboardy } = await import("clipboardy");
    const url = `http://localhost:${PORT}/`;
    await clipboardy.write(url);
    console.log(`App listening at ${url}`);
    console.log(`URL copied to clipboard.`);
  } else {
    console.log(`App listening on port ${PORT}`);
  }
  console.log("Press Ctrl+C to quit.");
  console.log("");
  
  return listener;
};

export default start;
