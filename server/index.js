import { WebSocketServer } from "ws";
import mysql from "mysql2/promise";

const port = Number(process.env.WS_PORT || 8787);

const dbConfig = {
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "photo_studio",
};

async function pingDatabase() {
  if (process.env.SKIP_MYSQL === "1") return { ok: false, reason: "SKIP_MYSQL enabled" };

  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.ping();
    await connection.end();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error.message };
  }
}

function send(socket, payload) {
  socket.send(JSON.stringify(payload));
}

const wss = new WebSocketServer({ port });

wss.on("connection", async (socket) => {
  const db = await pingDatabase();
  send(socket, {
    type: "system.ready",
    db,
    message: "Kaukuai Studio WebSocket service is online.",
  });

  socket.on("message", (raw) => {
    let event;
    try {
      event = JSON.parse(raw.toString());
    } catch {
      send(socket, { type: "error", message: "Invalid JSON payload." });
      return;
    }

    if (event.type === "job.start") {
      const steps = [
        ["upload.received", "已接收圖片並建立任務"],
        ["food.detected", "已偵測食物主體與可調整範圍"],
        ["style.composed", "已生成背景擺設與品牌光影"],
        ["raw.ready", "Camera Raw 參數可調整"],
        ["export.ready", "外送平台裁切與下載檔案已就緒"],
      ];

      steps.forEach(([type, message], index) => {
        setTimeout(() => {
          if (socket.readyState === socket.OPEN) {
            send(socket, {
              type,
              jobId: event.jobId,
              progress: Math.round(((index + 1) / steps.length) * 100),
              message,
            });
          }
        }, 450 * (index + 1));
      });
    }
  });
});

console.log(`WebSocket server listening on ws://localhost:${port}`);
