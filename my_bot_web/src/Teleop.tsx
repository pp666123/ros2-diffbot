import { useEffect, useRef, useState } from 'react'
import { MAX_ANGULAR, MAX_LINEAR } from './config'
import type { Ros } from './useRosbridge'

type Dir = 'forward' | 'back' | 'left' | 'right'

const KEY_TO_DIR: Record<string, Dir> = {
  w: 'forward', arrowup: 'forward',
  s: 'back', arrowdown: 'back',
  a: 'left', arrowleft: 'left',
  d: 'right', arrowright: 'right',
}

const BUTTONS: { dir: Dir; label: string; area: string }[] = [
  { dir: 'forward', label: '▲', area: 'up' },
  { dir: 'left', label: '◀', area: 'left' },
  { dir: 'right', label: '▶', area: 'right' },
  { dir: 'back', label: '▼', area: 'down' },
]

const zeroTwist = { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } }

export function Teleop({ ros }: { ros: Ros }) {
  const pressed = useRef(new Set<Dir>())
  const [active, setActive] = useState<Dir[]>([])
  const [speed, setSpeed] = useState(0.5)
  const [estop, setEstop] = useState(false)
  const [cmd, setCmd] = useState({ v: 0, w: 0 })
  const stopTicks = useRef(0)
  const statusRef = useRef(ros.status)
  statusRef.current = ros.status
  const { publish } = ros

  const press = (dir: Dir) => {
    pressed.current.add(dir)
    setActive([...pressed.current])
  }
  const release = (dir: Dir) => {
    pressed.current.delete(dir)
    setActive([...pressed.current])
  }
  const releaseAll = () => {
    pressed.current.clear()
    setActive([])
  }

  // 鍵盤：按下開始、放開停止；視窗失焦或切換分頁就全部放開
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault()
        setEstop((s) => !s)
        return
      }
      const dir = KEY_TO_DIR[e.key.toLowerCase()]
      if (dir) {
        e.preventDefault()
        press(dir)
      }
    }
    const up = (e: KeyboardEvent) => {
      const dir = KEY_TO_DIR[e.key.toLowerCase()]
      if (dir) release(dir)
    }
    const hidden = () => {
      if (document.hidden) releaseAll()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', releaseAll)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', releaseAll)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])

  // 每 0.1 秒送一次指令（10 Hz）：只在按住時送，放開後補送 3 次 0 讓車停下
  useEffect(() => {
    const timer = window.setInterval(() => {
      const p = pressed.current
      let v = (p.has('forward') ? 1 : 0) - (p.has('back') ? 1 : 0)
      let w = (p.has('left') ? 1 : 0) - (p.has('right') ? 1 : 0)
      if (estop || statusRef.current !== 'connected') {
        v = 0
        w = 0
      }
      v *= MAX_LINEAR * speed
      w *= MAX_ANGULAR * speed
      setCmd((old) => (old.v === v && old.w === w ? old : { v, w }))

      if (v !== 0 || w !== 0) {
        publish('/cmd_vel', 'geometry_msgs/msg/Twist', {
          linear: { x: v, y: 0, z: 0 },
          angular: { x: 0, y: 0, z: w },
        })
        stopTicks.current = 3
      } else if (stopTicks.current > 0) {
        publish('/cmd_vel', 'geometry_msgs/msg/Twist', zeroTwist)
        stopTicks.current -= 1
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [publish, speed, estop])

  return (
    <section className="card">
      <h2>操控</h2>
      <div className="dpad">
        {BUTTONS.map((b) => (
          <button
            key={b.dir}
            type="button"
            className={`pad ${b.area} ${active.includes(b.dir) ? 'on' : ''}`}
            aria-label={b.dir}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              press(b.dir)
            }}
            onPointerUp={() => release(b.dir)}
            onPointerCancel={() => release(b.dir)}
            onLostPointerCapture={() => release(b.dir)}
          >
            {b.label}
          </button>
        ))}
      </div>
      <p className="hint">鍵盤 W A S D 或方向鍵；按住才會動，放開就停</p>

      <label className="slider">
        速度上限 <b>{Math.round(speed * 100)}%</b>
        <input type="range" min={0.1} max={1} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
      </label>

      <button type="button" className={`estop ${estop ? 'on' : ''}`} onClick={() => setEstop((s) => !s)}>
        {estop ? '已急停：點這裡解除' : '急停（空白鍵）'}
      </button>

      <dl className="readout">
        <div><dt>送出 linear.x</dt><dd>{cmd.v.toFixed(2)} m/s</dd></div>
        <div><dt>送出 angular.z</dt><dd>{cmd.w.toFixed(2)} rad/s</dd></div>
      </dl>
    </section>
  )
}
