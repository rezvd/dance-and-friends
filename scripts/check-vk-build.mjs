import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parse } from 'parse5'

const html = await readFile('dist/vk/index.html', 'utf8')
const document = parse(html)
const nodes = []
function walk(node) {
  nodes.push(node)
  for (const child of node.childNodes ?? []) walk(child)
}
walk(document)
const attribute = (node, name) => node.attrs?.find((item) => item.name === name)?.value
const find = (tag, name, value) => nodes.find((node) =>
  node.tagName === tag && attribute(node, name) === value)

assert.ok(find('div', 'id', 'root'), 'Missing mini-app React root')
assert.ok(find('body', 'class', 'vk-mini-app'), 'Missing mini-app layout')
assert.ok(find('base', 'target', '_blank'), 'Site links must leave the mini-app open')
assert.ok(find('meta', 'name', 'referrer')?.attrs.some((item) =>
  item.name === 'content' && item.value === 'origin'), 'Launch parameters must not be sent as referrers')
assert.match(attribute(find('meta', 'name', 'robots'), 'content'), /\bnoindex\b/)
assert.equal(attribute(find('link', 'rel', 'canonical'), 'href'),
  'https://dance-and-friends-omsk.ru/schedule/')

const scripts = nodes.filter((node) => node.tagName === 'script')
assert.ok(scripts.length > 0, 'Missing mini-app entry script')
for (const script of scripts) {
  const src = attribute(script, 'src')
  // Keep the website's analytics bootstrap out of VK launch URLs.
  assert.ok(src?.startsWith('/assets/') && src.endsWith('.js'), 'Unexpected mini-app script')
  assert.equal(attribute(script, 'type'), 'module')
}
for (const node of nodes) {
  for (const name of ['src', 'href']) {
    const value = attribute(node, name)
    if (value?.startsWith('/assets/')) await access(resolve('dist', `.${value}`))
  }
}
console.log('[VK] Mini-app HTML, entry, assets, external navigation and indexing policy OK')
