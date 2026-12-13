import { useEffect, useRef } from 'react'
import type { Ros } from './useRosbridge'

const RANGE = 4 // 畫面顯示到 4 公尺

// 把 /scan 畫成俯視雷達圖：車在正中間、車頭朝上
export function RadarView({ ros, small = false }: { ros: Ros; small?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  const { subscribe } = ros
  useEffect(() => {
    return subscribe('/scan', 'sensor_msgs/msg/LaserScan', (scan) => {
      const c = canvas.current
      if (!c) return
      const ctx = c.getContext('2d')
      if (!ctx) return
      const size = c.width
      const mid = size / 2
      const scale = mid / RANGE

      ctx.fillStyle = '#0b1220'
      ctx.fillRect(0, 0, size, size)
      ctx.strokeStyle = '#1f3350'
      for (let r = 1; r <= RANGE; r++) {
        ctx.beginPath()
        ctx.arc(mid, mid, r * scale, 0, Math.PI * 2)
        ctx.stroke()
      }

      ctx.fillStyle = '#ff5b5b'
      scan.ranges.forEach((r: number | null, i: number) => {
        if (r === null || !Number.isFinite(r) || r < scan.range_min || r > scan.range_max) return
        const a = scan.angle_min + i * scan.angle_increment
        const x = r * Math.cos(a) // 機器人座標：x 朝前
        const y = r * Math.sin(a) //             y 朝左
        ctx.fillRect(mid - y * scale - 1.5, mid - x * scale - 1.5, 3, 3)
      })

      ctx.fillStyle = '#4da3ff'
      ctx.beginPath()
      ctx.moveTo(mid, mid - 10)
      ctx.lineTo(mid - 7, mid + 7)
      ctx.lineTo(mid + 7, mid + 7)
      ctx.closePath()
      ctx.fill()
    }, small ? 300 : 100)
  }, [subscribe, small])

  return <canvas ref={canvas} className="radar" width={small ? 240 : 480} height={small ? 240 : 480} />
}
