import { useEffect, useState } from 'react'
import { VIDEO_URL } from './config'

interface Props {
    topic: string
    small?: boolean
}

// 影像不走 rosbridge，而是直接向 web_video_server 要 MJPEG 串流
export function CameraView({ topic, small = false }: Props) {
    const [failed, setFailed] = useState(false)
    const [attempt, setAttempt] = useState(0)
    const size = small ? '&width=320&height=240&quality=40' : '&width=640&height=480&quality=70'
    const src = `${VIDEO_URL}/stream?topic=${topic}&type=mjpeg${size}&t=${attempt}`


    useEffect(() => {
        if (!failed) return
        const timer = window.setTimeout(() => {
            setFailed(false)
            setAttempt((a) => a + 1)
        }, 3000)
        return () => window.clearTimeout(timer)
    }, [failed])

    if (failed) {
        return (
            <div className="placeholder">
                <p>收不到影像</p>
                <small>{topic}</small>
                <small>確認 web_video_server 有在跑（3 秒後自動重試）</small>
            </div>
        )
    }
    return <img className="video" src={src} alt={topic} onError={() => setFailed(true)} />
}
