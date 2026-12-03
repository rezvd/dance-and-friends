import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { VkApp } from '@/app/providers/vk-app'
import { initializeVkMiniApp } from '@/shared/lib/vk-mini-app'
import '@/app/styles/index.css'
import '@/app/styles/vk-mini-app.css'

initializeVkMiniApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <VkApp />
  </StrictMode>,
)
