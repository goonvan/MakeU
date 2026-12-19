import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
if (!process.stdin.isTTY) throw Error("Use an interactive terminal");
const sink = new Writable({
  write(chunk, enc, done) {
    done();
  },
});
const rl = createInterface({
  input: process.stdin,
  output: sink,
  terminal: true,
});
process.stdout.write("New MiniMax API key (hidden): ");
const key = (await rl.question("")).trim();
rl.close();
console.log();
if (!key) throw Error("Empty key");
process.env.MINIMAX_API_KEY = key;
process.env.PORT = "3010";
process.env.MINIMAX_REGION = process.argv.includes("--global")
  ? "global"
  : "cn";
await import("./server.mjs");
