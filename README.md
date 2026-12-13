# my_bot：ROS 2 雙輪差速機器人（模擬＋網頁操控台）

從零開始建立的 ROS 2 移動機器人專案：在 Gazebo 模擬一台裝有 LiDAR、IMU 與三台攝影機的雙輪差速車，並以 React 打造網頁操控台，透過 rosbridge 即時顯示多視角影像與感測資料，並可直接在網頁上遙控。最終目標是同一套軟體可直接部署到樹莓派實體車。

> 📸 示範畫面（請放入自己的截圖）
>
> ![網頁操控台](docs/web_console.png)
> ![RViz 中的 LiDAR 掃描](docs/rviz_lidar.png)

## 功能

- **差速車模型**：以 URDF／Xacro 描述車身、驅動輪、萬向輪、感測器，包含碰撞與慣性參數
- **Gazebo Harmonic 模擬**：差速驅動外掛、自訂場地、`ros_gz_bridge` 雙向橋接
- **感測器**：2D LiDAR（360°、10 Hz）、IMU（50 Hz）、車頭／跟拍／俯視三台攝影機
- **TF 樹**：`odom → base_footprint → base_link → 各感測器與輪子`，符合 REP 103／REP 105
- **網頁操控台**（React＋TypeScript）
  - 四個視角：三路 MJPEG 影像串流＋以 Canvas 繪製的 LiDAR 雷達圖，點縮圖切換主畫面
  - 即時顯示里程計位置、方向與速度
  - 鍵盤（W A S D）與觸控方向鍵遙控，速度上限與急停
  - 失效安全設計：按住才動、放開補送停止指令、視窗失焦或切換分頁自動停車；不操控時不發布，避免與自主導航搶 `/cmd_vel`
  - 自行實作的 rosbridge v2 WebSocket 客戶端（React hook），支援斷線重連、自動恢復訂閱、同 topic 共用訂閱
- **控制練習**（turtlesim）：開迴路／閉迴路畫正方形、以狀態機與 P 控制器修正方向誤差，Python 與 C++ 版本

## 系統架構

```mermaid
flowchart LR
  subgraph Gazebo
    S[車子模型<br/>LiDAR / IMU / 攝影機]
  end
  S <-->|gz-transport| B[ros_gz_bridge]
  B -->|/scan /imu /odom /tf /clock<br/>/camera/*/image_raw| R((ROS 2))
  R -->|/cmd_vel| B
  R --> RSP[robot_state_publisher]
  R --> WVS[web_video_server :8080]
  R <--> RB[rosbridge :9090]
  WVS -->|MJPEG| W[React 網頁操控台]
  RB <-->|WebSocket JSON| W
```

## 技術

| 類別 | 使用 |
|---|---|
| 機器人 | ROS 2 Jazzy、Gazebo Harmonic、URDF／Xacro、TF2、RViz2 |
| 語言 | Python（rclpy）、C++（rclcpp）、TypeScript |
| 前端 | React、Vite、Canvas、WebSocket |
| 網頁橋接 | rosbridge_suite、web_video_server |
| 環境 | Ubuntu 24.04（WSL2）、colcon |

## 專案結構

```
.
├── my_first_pkg/      # Python 節點：發布者、訂閱者、開迴路／閉迴路正方形（turtlesim）
├── my_cpp_pkg/        # C++ 版發布者節點
├── my_bot/            # 機器人本體
│   ├── urdf/          #   my_bot.urdf.xacro、sensors.xacro、cameras.xacro、gazebo.xacro
│   ├── launch/        #   display / sim / web launch 檔
│   ├── worlds/        #   Gazebo 場地
│   ├── config/        #   bridge.yaml
│   └── rviz/          #   RViz 設定
└── my_bot_web/        # React 網頁操控台（含 COLCON_IGNORE，colcon 不會掃描）
```

## 執行

環境：Ubuntu 24.04＋ROS 2 Jazzy＋Gazebo Harmonic、Node.js LTS。

```bash
# 取得程式碼（放在工作區的 src 裡）
mkdir -p ~/ros2_ws && cd ~/ros2_ws
git clone <這個 repo 的網址> src

# 安裝相依套件並建置
sudo apt install -y ros-jazzy-rosbridge-suite ros-jazzy-web-video-server ros-jazzy-teleop-twist-keyboard
cd ~/ros2_ws && colcon build && source install/setup.bash

# 網頁相依套件
cd ~/ros2_ws/src/my_bot_web && npm install
```

| 終端機 | 指令 |
|---|---|
| 1 | `ros2 launch my_bot sim.launch.py` |
| 2 | `ros2 launch my_bot web.launch.py` |
| 3 | `cd ~/ros2_ws/src/my_bot_web && npm run dev`，瀏覽器開 `http://localhost:5173` |

網頁右側的操控面板即可開車（先點一下網頁取得鍵盤焦點）。也可以改用終端機的 `ros2 run teleop_twist_keyboard teleop_twist_keyboard`，但兩者不要同時使用。

## 進度

- [x] ROS 2 基礎：節點、topic、Python／C++ 套件
- [x] 控制：開迴路 vs 閉迴路、狀態機、P 控制器
- [x] 機器人模型：URDF、Xacro、RViz
- [x] Gazebo 模擬：差速驅動、LiDAR、IMU、TF
- [x] 網頁操控台：四視角影像、LiDAR 雷達圖、里程計
- [x] 網頁遙控（鍵盤／觸控、急停、失效安全設計）
- [ ] SLAM 建圖（slam_toolbox）與 Nav2 自主導航
- [ ] 自寫 A* 路徑規劃與 Pure Pursuit 路徑追蹤
- [ ] 網頁點地圖導航
- [ ] 樹莓派＋ESP32 實體車、感測器融合（EKF）