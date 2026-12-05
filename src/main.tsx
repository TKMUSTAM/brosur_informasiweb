import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { CMSProvider } from './context/CMSContext'
import { applyDevicePerfClass } from './lib/devicePerf'
import App from './App'
import './index.css'

applyDevicePerfClass()

// Catatan: Structured Data (JSON-LD) Organization kini statis di index.html
// agar terbaca crawler/search engine tanpa eksekusi JavaScript.

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CMSProvider>
        <App />
      </CMSProvider>
    </BrowserRouter>
  </StrictMode>,
)
