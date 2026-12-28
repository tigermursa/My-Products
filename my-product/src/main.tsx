import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <Toaster
      position="bottom-center"
      toastOptions={{
        style: {
          background: '#16162e',
          color: '#e7e7f4',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '12px',
        },
        success: { iconTheme: { primary: '#10b981', secondary: '#0b0b1a' } },
        error: { iconTheme: { primary: '#f43f5e', secondary: '#0b0b1a' } },
      }}
    />
  </StrictMode>,
)
