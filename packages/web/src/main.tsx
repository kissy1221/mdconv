import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('#root が index.html に存在しません')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
