import { useSyncExternalStore } from 'react'

import { VkCommunityInstall } from '@/features/vk-community-install'
import { EventCalendar } from '@/widgets/event-calendar'

function subscribeToLocation(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function isInstallationMode() {
  return ['#install', '#/install'].includes(window.location.hash)
}

export function VkApp() {
  const installing = useSyncExternalStore(subscribeToLocation, isInstallationMode, () => false)

  return (
    <main
      className="vk-mini-app__content"
      aria-label={installing ? 'Подключение календаря к группе' : 'Расписание занятий и мероприятий'}
    >
      {installing ? <VkCommunityInstall /> : <EventCalendar />}
    </main>
  )
}
