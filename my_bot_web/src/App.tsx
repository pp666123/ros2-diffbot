import { useState } from 'react'
import { CameraView } from './CameraView'
import { RadarView } from './RadarView'
import { Telemetry } from './Telemetry'
import { Teleop } from './Teleop'
import { ROSBRIDGE_URL, VIEWS, type View } from './config'
import { useRosbridge, type Ros } from './useRosbridge'
import './App.css'

const STATUS_TEXT = { connecting: '連線中…', connected: '已連線', disconnected: '未連線' }

function ViewContent({ view, ros, small }: { view: View; ros: Ros; small?: boolean }) {
  return view.kind === 'camera' ? <CameraView topic={view.topic} small={small} /> : <RadarView ros={ros} small={small} />
}

export default function App() {
  const ros = useRosbridge(ROSBRIDGE_URL)
  const [mainId, setMainId] = useState(VIEWS[0].id)
  const main = VIEWS.find((v) => v.id === mainId) ?? VIEWS[0]
  const others = VIEWS.filter((v) => v.id !== main.id)

  return (
    <div className="app">
      <header>
        <h1>my_bot 操控台</h1>
        <span className={`status ${ros.status}`}>● {STATUS_TEXT[ros.status]}</span>
      </header>

      <main>
        <section className="views">
          <div className="main-view">
            <span className="tag">{main.label}</span>
            <ViewContent view={main} ros={ros} />
          </div>
          <div className="thumbs">
            {others.map((v) => (
              <button key={v.id} type="button" className="thumb" onClick={() => setMainId(v.id)}>
                <span className="tag">{v.label}</span>
                <ViewContent view={v} ros={ros} small />
              </button>
            ))}
          </div>
        </section>

        <aside>
          <Teleop ros={ros} />
          <Telemetry ros={ros} />
        </aside>
      </main>
    </div>
  )
}
