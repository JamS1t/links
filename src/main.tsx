import { hydrateRoot, createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { endIntro } from './lib/intro.ts'

const root = document.getElementById('root')!
// The build puts the finished page in #root (prerender.tsx); in dev it is empty.
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)

// After the first commit, so the header logo exists to fly to.
requestAnimationFrame(endIntro)
