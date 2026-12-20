import { createServer } from "node:http";
import { makeup } from "./makeup.mjs";
export const server = createServer(makeup);
server.requestTimeout = 30000;
server.listen(Number(process.env.PORT || 8080), "0.0.0.0");
