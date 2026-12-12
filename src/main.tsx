import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ChatWidget } from '@/components/chat-widget'
import { Toaster } from '@/components/toast'

// The build prerenders <App /> into index.html (vite.config.ts), so the page paints before this script runs;
// here it only hydrates. The chat and toasts read window state on first render, so they mount client-side only.
if (typeof window !== 'undefined') {
  hydrateRoot(
    document.getElementById('root')!,
    <StrictMode>
      <App />
    </StrictMode>,
  )
  createRoot(document.body.appendChild(document.createElement('div'))).render(
    <>
      <ChatWidget />
      <Toaster />
    </>,
  )
}

export async function prerender() {
  const { renderToString } = await import('preact-render-to-string')
  return { html: renderToString(<App />) }
}
