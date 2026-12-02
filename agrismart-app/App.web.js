import { useEffect, useRef, useState } from 'react'
import smartDocument from './smart-model/smartDocument'
import { documentWithPlots, plotStorageKey } from './smart-model/src/plot-storage'
import { documentWithDevice, deviceStorageKey } from './smart-model/src/device-storage'
import { documentWithSettings, settingsStorageKey } from './smart-model/src/settings-storage'
import { hostReply, readHostRequest } from './smart-model/src/host-bridge'
import { handleModelRequest } from './model-host'

export default function App() {
  const frame = useRef(null)
  const [html] = useState(() => {
    const load = (key) => {
      try { return window.localStorage.getItem(key) } catch { return null }
    }
    return documentWithSettings(documentWithDevice(documentWithPlots(smartDocument, load(plotStorageKey)), load(deviceStorageKey)), load(settingsStorageKey))
  })

  useEffect(() => {
    async function handleMessage(event) {
      const child = frame.current?.contentWindow
      if (!child || event.source !== child) return
      const request = readHostRequest(event.data)
      if (!request) return
      const reply = await handleModelRequest(request, window.localStorage).then(
        (value) => hostReply(request.id, true, value),
        () => hostReply(request.id, false),
      )
      child.postMessage(reply, '*')
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [])

  return (
    <iframe
      ref={frame}
      title="AgriSmart"
      sandbox="allow-scripts allow-forms"
      srcDoc={html}
      style={{ width: '100%', height: '100dvh', border: 0, display: 'block' }}
    />
  )
}
