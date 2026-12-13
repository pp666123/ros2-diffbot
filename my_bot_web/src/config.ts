// 用網頁自己的網址當主機名稱：在電腦上是 localhost，用手機連時會自動變成電腦的 IP
const host = window.location.hostname || 'localhost'

export const ROSBRIDGE_URL = `ws://${host}:9090`
export const VIDEO_URL = `http://${host}:8080`

export const MAX_LINEAR = 0.5 // m/s
export const MAX_ANGULAR = 1.5 // rad/s

export type View =
  | { id: string; label: string; kind: 'camera'; topic: string }
  | { id: string; label: string; kind: 'radar' }

export const VIEWS: View[] = [
  { id: 'front', label: '車頭鏡頭', kind: 'camera', topic: '/camera/front/image_raw' },
  { id: 'chase', label: '跟拍視角', kind: 'camera', topic: '/camera/chase/image_raw' },
  { id: 'top', label: '俯視全景', kind: 'camera', topic: '/camera/top/image_raw' },
  { id: 'radar', label: 'LiDAR 雷達圖', kind: 'radar' },
]
