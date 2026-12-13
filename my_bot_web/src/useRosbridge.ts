import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type RosStatus = 'connecting' | 'connected' | 'disconnected'
type Handler = (msg: any) => void

interface Subscription {
  type: string
  throttle: number
  handlers: Set<Handler>
}

// 自己寫的 rosbridge 用戶端：透過 WebSocket 收發 JSON
export function useRosbridge(url: string) {
  const ws = useRef<WebSocket | null>(null)
  const subs = useRef(new Map<string, Subscription>())
  const advertised = useRef(new Map<string, string>())
  const [status, setStatus] = useState<RosStatus>('connecting')

  const send = useCallback((obj: object) => {
    const s = ws.current
    if (s && s.readyState === WebSocket.OPEN) s.send(JSON.stringify(obj))
  }, [])

  useEffect(() => {
    let stopped = false
    let retry: number | undefined

    const connect = () => {
      setStatus('connecting')
      const s = new WebSocket(url)
      ws.current = s

      s.onopen = () => {
        setStatus('connected')
        advertised.current.forEach((type, topic) => s.send(JSON.stringify({ op: 'advertise', topic, type })))
        subs.current.forEach((sub, topic) =>
          s.send(JSON.stringify({ op: 'subscribe', topic, type: sub.type, throttle_rate: sub.throttle, queue_length: 1 })),
        )
      }

      s.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.op === 'publish') subs.current.get(data.topic)?.handlers.forEach((h) => h(data.msg))
      }

      s.onclose = () => {
        setStatus('disconnected')
        if (!stopped) retry = window.setTimeout(connect, 2000)
      }
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(retry)
      ws.current?.close()
    }
  }, [url])

  const subscribe = useCallback(
    (topic: string, type: string, handler: Handler, throttleMs = 0) => {
      let sub = subs.current.get(topic)
      if (!sub) {
        sub = { type, throttle: throttleMs, handlers: new Set() }
        subs.current.set(topic, sub)
        send({ op: 'subscribe', topic, type, throttle_rate: throttleMs, queue_length: 1 })
      }
      sub.handlers.add(handler)
      return () => {
        const current = subs.current.get(topic)
        if (!current) return
        current.handlers.delete(handler)
        if (current.handlers.size === 0) {
          subs.current.delete(topic)
          send({ op: 'unsubscribe', topic })
        }
      }
    },
    [send],
  )

  const publish = useCallback(
    (topic: string, type: string, msg: object) => {
      if (!advertised.current.has(topic)) {
        advertised.current.set(topic, type)
        send({ op: 'advertise', topic, type })
      }
      send({ op: 'publish', topic, msg })
    },
    [send],
  )

  return useMemo(() => ({ status, subscribe, publish }), [status, subscribe, publish])
}

export type Ros = ReturnType<typeof useRosbridge>
