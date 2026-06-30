# Kaukuai AI Food Photo Studio

AI 美食照片優化 SaaS 原型，提供單張美食照優化、商業菜單批次處理、品牌風格鎖定、Camera Raw 參數控制、外送平台裁切與 WebSocket 即時任務狀態。

## 開發

```bash
npm install
npm run dev:all
```

前端預設執行於 Vite 顯示的 localhost URL。WebSocket 服務預設為 `ws://localhost:8787`。

## MySQL

```bash
mysql -u root < server/schema.sql
```

可用環境變數設定連線：

```bash
MYSQL_HOST=127.0.0.1 MYSQL_USER=root MYSQL_PASSWORD= MYSQL_DATABASE=photo_studio npm run server
```
