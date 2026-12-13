# my_bot_web

my_bot 的網頁操控台（React + TypeScript + Vite）。

- 三路攝影機影像：web_video_server（MJPEG，8080 埠）
- LiDAR 雷達圖、里程計、遙控：rosbridge（WebSocket，9090 埠），自行實作的 `useRosbridge` hook

```bash
npm install
npm run dev   # http://localhost:5173
```

需先啟動 `ros2 launch my_bot sim.launch.py` 與 `ros2 launch my_bot web.launch.py`。
