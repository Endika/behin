import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { copyText, h, icon, selectContents } from '@/dom'
import { setLocale, t } from '@/i18n'
import { copyButton } from '@/views/copy'

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
}

beforeEach(() => {
  setLocale('en')
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
  vi.restoreAllMocks()
  vi.useRealTimers()
  window.getSelection()?.removeAllRanges()
  document.body.replaceChildren()
})

describe('h', () => {
  it('sets attributes, listeners and children, skipping empty values', () => {
    const onclick = vi.fn()
    const el = h(
      'button',
      { id: 'a', hidden: true, disabled: false, title: undefined, onclick },
      'x',
      null,
      false,
      undefined,
      h('b'),
      'y',
    )
    expect(el.getAttributeNames().sort()).toEqual(['hidden', 'id'])
    expect(el.getAttribute('hidden')).toBe('')
    expect(el.childNodes).toHaveLength(3)
    expect(el.textContent).toBe('xy')
    el.click()
    expect(onclick).toHaveBeenCalledTimes(1)
  })
})

describe('icon', () => {
  it('renders an svg with the base class plus the given one', () => {
    expect(icon('lock').tagName).toBe('svg')
    expect([...icon('lock').classList]).toEqual(['icon'])
    expect([...icon('lock', 'big').classList]).toEqual(['icon', 'big'])
    expect(icon('check').innerHTML).not.toBe(icon('copy').innerHTML)
  })
})

describe('selectContents', () => {
  it.each(['input', 'textarea'] as const)('focuses and selects the text of a %s', (tag) => {
    const field = h(tag)
    field.value = 'hello'
    document.body.append(field)
    selectContents(field)
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 5])
  })

  it('replaces the page selection with the element contents', () => {
    const other = h('p', {}, 'other')
    const target = h('p', {}, 'target')
    document.body.append(other, target)
    selectContents(other)
    selectContents(target)
    expect(window.getSelection()?.toString()).toBe('target')
    expect(window.getSelection()?.rangeCount).toBe(1)
  })

  it('does not throw when there is no selection', () => {
    vi.spyOn(window, 'getSelection').mockReturnValue(null)
    expect(() => selectContents(h('p', {}, 'x'))).not.toThrow()
  })
})

describe('copyText', () => {
  it('writes to the clipboard', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)
    expect(await copyText('secret', h('p'))).toBe(true)
    expect(writeText).toHaveBeenCalledWith('secret')
  })

  it('selects the fallback target when the clipboard fails', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')))
    const target = h('p', {}, 'link')
    document.body.append(target)
    expect(await copyText('secret', target)).toBe(false)
    expect(window.getSelection()?.toString()).toBe('link')
  })
})

describe('copyButton', () => {
  function setup(works: boolean) {
    vi.useFakeTimers()
    stubClipboard(() => (works ? Promise.resolve() : Promise.reject(new Error('denied'))))
    const note = h('p', {}, 'old note')
    const button = copyButton('text', h('p'), note, 'copyLink', 'primary')
    const click = async () => {
      button.click()
      await vi.advanceTimersByTimeAsync(0)
    }
    const shows = (iconName: 'copy' | 'check', label: string) => {
      expect(button.firstElementChild?.innerHTML).toBe(icon(iconName).innerHTML)
      expect(button.textContent).toBe(label)
    }
    return { button, note, click, shows }
  }

  it('starts as a plain button with the copy icon and its label', () => {
    const { button, shows } = setup(true)
    expect(button.type).toBe('button')
    expect(button.className).toBe('primary')
    shows('copy', t('copyLink'))
  })

  it('confirms for two seconds, restarting the countdown on each click', async () => {
    const { note, click, shows } = setup(true)
    await click()
    shows('check', t('copied'))
    expect(note.textContent).toBe('')
    await vi.advanceTimersByTimeAsync(1500)
    await click()
    await vi.advanceTimersByTimeAsync(1500)
    shows('check', t('copied'))
    await vi.advanceTimersByTimeAsync(500)
    shows('copy', t('copyLink'))
  })

  it('reports a failed copy without starting the countdown', async () => {
    const { note, click, shows } = setup(false)
    await click()
    shows('copy', t('copyLink'))
    expect(note.textContent).toBe(t('copyFailed'))
    expect(vi.getTimerCount()).toBe(0)
  })
})
