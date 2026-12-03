import bridge, { type Insets } from '@vkontakte/vk-bridge'

let initialization: Promise<unknown> | undefined

function applyInsets(insets: Partial<Insets>) {
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    const value = insets[side]
    if (typeof value === 'number' && Number.isFinite(value)) {
      document.documentElement.style.setProperty(
        `--vk-inset-${side}`,
        `${Math.max(0, value)}px`,
      )
    }
  }
}

export function initializeVkMiniApp() {
  // The same entry can be opened in an ordinary browser for local development.
  if (!bridge.isEmbedded()) return
  if (initialization) return initialization

  bridge.subscribe(({ detail }) => {
    if (
      detail.type === 'VKWebAppUpdateConfig' ||
      detail.type === 'VKWebAppUpdateInsets'
    ) {
      const { data } = detail
      if (data && typeof data === 'object' && 'insets' in data && data.insets) {
        applyInsets(data.insets)
      }
    }
  })

  // Initialization must not wait for Google requests or prevent the calendar
  // from rendering when a host does not support a configuration method.
  initialization = bridge.send('VKWebAppInit')
  void initialization
    .then(() => bridge.send('VKWebAppGetConfig'))
    .then((config) => {
      if ('insets' in config && config.insets) applyInsets(config.insets)
    })
    .catch(() => {
      console.warn('Не удалось получить параметры отображения VK')
    })

  return initialization
}

export function isInsideVk() {
  return bridge.isEmbedded()
}

export async function addCalendarToCommunity() {
  if (!isInsideVk()) throw new Error('Откройте приложение внутри VK')
  await initializeVkMiniApp()
  return bridge.send('VKWebAppAddToCommunity', {})
}
