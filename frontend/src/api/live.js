import { useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'

/** ws(s)://<backend>/ws: same host in dev (Vite proxies /ws) and behind nginx; VITE_API_URL when split. */
function socketUrl() {
  const api = import.meta.env.VITE_API_URL
  if (api) return `${api.replace(/^http/, 'ws').replace(/\/$/, '')}/ws`
  const { protocol, host } = window.location
  return `${protocol === 'https:' ? 'wss' : 'ws'}://${host}/ws`
}

/**
 * Subscribes to live seat changes for one trip. Reconnects automatically.
 * @returns {{ connected: boolean }}
 */
export function useTripLive(tripId, onEvent) {
  const [connected, setConnected] = useState(false)
  const handler = useRef(onEvent)
  handler.current = onEvent

  useEffect(() => {
    if (!tripId) return undefined
    const client = new Client({
      brokerURL: socketUrl(),
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnected(true)
        client.subscribe(`/topic/trips/${tripId}`, (msg) => {
          try {
            handler.current?.(JSON.parse(msg.body))
          } catch {
            /* ignore malformed messages */
          }
        })
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: () => setConnected(false),
    })
    client.activate()
    return () => {
      client.deactivate()
    }
  }, [tripId])

  return { connected }
}
