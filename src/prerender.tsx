import { renderToString } from 'preact-render-to-string'
import App from './App.tsx'

/** Run by the build (vite.config.ts): the finished page goes into index.html, so it shows before any script runs. */
export async function prerender() {
  return { html: renderToString(<App />) }
}
