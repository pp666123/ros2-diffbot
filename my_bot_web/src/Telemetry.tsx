import { useEffect, useState } from 'react'
import type { Ros } from './useRosbridge'

interface Odom {
  x: number
  y: number
  yaw: number
  v: number
  w: number
}

export function Telemetry({ ros }: { ros: Ros }) {
  const [odom, setOdom] = useState<Odom | null>(null)

  const { subscribe } = ros
  useEffect(() => {
    return subscribe('/odom', 'nav_msgs/msg/Odometry', (msg) => {
      const p = msg.pose.pose
      const q = p.orientation
      const yaw = Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z))
      setOdom({ x: p.position.x, y: p.position.y, yaw, v: msg.twist.twist.linear.x, w: msg.twist.twist.angular.z })
    }, 200)
  }, [subscribe])

  return (
    <section className="card">
      <h2>車子狀態（/odom）</h2>
      {odom ? (
        <dl className="readout">
          <div><dt>位置 x</dt><dd>{odom.x.toFixed(2)} m</dd></div>
          <div><dt>位置 y</dt><dd>{odom.y.toFixed(2)} m</dd></div>
          <div><dt>方向</dt><dd>{((odom.yaw * 180) / Math.PI).toFixed(0)}°</dd></div>
          <div><dt>速度</dt><dd>{odom.v.toFixed(2)} m/s</dd></div>
          <div><dt>轉速</dt><dd>{odom.w.toFixed(2)} rad/s</dd></div>
        </dl>
      ) : (
        <p className="hint">還沒收到 /odom</p>
      )}
    </section>
  )
}
