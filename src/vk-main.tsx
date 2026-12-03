import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initializeVkMiniApp } from '@/shared/lib/vk-mini-app'
import { EventCalendar } from '@/widgets/event-calendar'
import '@/app/styles/index.css'
import '@/app/styles/vk-mini-app.css'

initializeVkMiniApp()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main className="vk-mini-app__content" aria-label="Расписание занятий и мероприятий">
      <EventCalendar />
    </main>
  </StrictMode>,
)
