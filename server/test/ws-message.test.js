import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WebSocket } from "ws";

const SERVER = fileURLToPath(new URL("../index.js", import.meta.url));

function startServer() {
  const port = 40000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("server did not start")), 5000);
    child.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("listening")) {
        clearTimeout(timer);
        resolve({ child, port });
      }
    });
    child.on("exit", (code) => reject(new Error(`server exited early: ${code}`)));
  });
}

function connect(port) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    ws.once("open", () => resolve(ws));
    ws.once("error", reject);
  });
}

function waitForType(ws, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ${type} message`)), 3000);
    ws.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.type === type) {
        clearTimeout(timer);
        resolve(msg);
      }
    });
  });
}

test("malformed JSON values do not crash the server or other connections", async (t) => {
  const { child, port } = await startServer();
  let exited = false;
  child.on("exit", () => {
    exited = true;
  });
  t.after(() => child.kill());

  const other = await connect(port);
  const bad = await connect(port);
  for (const payload of ["null", "42", '"text"', "[]", "true", '{"type":5}']) {
    bad.send(payload);
  }
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(exited, false, "server process exited after malformed message");

  const created = waitForType(other, "room-created");
  other.send(JSON.stringify({ type: "create" }));
  const msg = await created;
  assert.equal(typeof msg.code, "string");

  other.close();
  bad.close();
});
