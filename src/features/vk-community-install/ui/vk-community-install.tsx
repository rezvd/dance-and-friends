import { useState } from 'react'

import { addCalendarToCommunity, isInsideVk } from '@/shared/lib/vk-mini-app'
import { Button } from '@/shared/ui/button'

import './vk-community-install.css'

const communityId = 238903782

export function VkCommunityInstall() {
  const [status, setStatus] = useState<'idle' | 'pending' | 'installed' | 'other-community' | 'error'>('idle')
  const insideVk = isInsideVk()

  const install = async () => {
    setStatus('pending')
    try {
      const { group_id: groupId } = await addCalendarToCommunity()
      if (!Number.isSafeInteger(groupId) || groupId <= 0) {
        setStatus('error')
      } else {
        setStatus(groupId === communityId ? 'installed' : 'other-community')
      }
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="vk-community-install">
      <h1>Расписание в группе Dance&Friends</h1>
      <p>Добавьте календарь как приложение сообщества, чтобы у группы появилась своя кнопка запуска</p>

      {insideVk ? (
        <>
          {status !== 'installed' ? (
            <>
              <p>В открывшемся окне VK выберите Dance&Friends и подтвердите установку от имени администратора группы</p>
              <Button disabled={status === 'pending'} onClick={install}>
                {status === 'pending' ? 'Ожидаем подтверждение VK' : 'Добавить в сообщество'}
              </Button>
            </>
          ) : null}

          {status === 'installed' ? (
            <div className="vk-community-install__result" role="status">
              <p>Календарь добавлен в Dance&Friends</p>
              <p>В группе откройте «Управление → Приложения», настройте кнопку «Расписание» и проверьте запуск через неё</p>
              <a href={`https://vk.ru/club${communityId}`} target="_blank" rel="noopener noreferrer">Открыть группу</a>
            </div>
          ) : null}

          {status === 'other-community' ? (
            <p role="alert">Выбрано другое сообщество — повторите установку и выберите Dance&Friends</p>
          ) : null}

          {status === 'error' ? (
            <p role="alert">Установка не завершена — попробуйте ещё раз и подтвердите выбор группы в окне VK<br />Если окно не появляется, проверьте в кабинете разработчика, что для приложения разрешена установка в сообщества</p>
          ) : null}
        </>
      ) : (
        <>
          <p>Для установки откройте этот экран внутри приложения VK под аккаунтом администратора группы</p>
          <a href="https://vk.ru/app54940342#install" target="_blank" rel="noopener noreferrer">Открыть подключение в VK</a>
        </>
      )}

      <a className="vk-community-install__back" href="#" target="_self">Вернуться к календарю</a>
    </section>
  )
}
