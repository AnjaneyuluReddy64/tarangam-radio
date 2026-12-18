import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'sonner'
import App from './App'
import { I18nProvider } from './i18n'
import '@fontsource/anek-telugu/400.css'
import '@fontsource/anek-telugu/500.css'
import '@fontsource/anek-telugu/600.css'
import '@fontsource/anek-telugu/700.css'
import '@fontsource/anek-telugu/800.css'
import '@fontsource/martian-mono/400.css'
import '@fontsource/martian-mono/500.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
    <Toaster theme="dark" position="top-center" />
  </StrictMode>,
)
