import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sheet } from './Sheet'

describe('編集シート', () => {
  it('閉じるボタン、背面、Escapeで閉じる。中身のクリックでは閉じない', async () => {
    const user = userEvent.setup()
    const close = vi.fn()
    render(
      <Sheet title="予定を編集" onClose={close}>
        <input aria-label="件名" />
      </Sheet>,
    )
    const dialog = screen.getByRole('dialog', { name: '予定を編集' })
    expect(dialog).toHaveAttribute('open')
    await user.click(within(dialog).getByRole('textbox'))
    expect(close).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: '閉じる' }))
    expect(close).toHaveBeenCalledTimes(1)
    fireEvent.mouseDown(dialog)
    expect(close).toHaveBeenCalledTimes(2)
    expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(false)
    expect(close).toHaveBeenCalledTimes(3)
  })

  it('保存中はキャンセルを阻止し、保存終了後は閉じられる', async () => {
    const user = userEvent.setup()
    const close = vi.fn()
    const makeSheet = (busy: boolean) => (
      <Sheet title="予定を編集" onClose={close} busy={busy}>
        内容
      </Sheet>
    )
    const { rerender } = render(makeSheet(true))
    const dialog = screen.getByRole('dialog')
    const button = within(dialog).getByRole('button', { name: '閉じる' })
    expect(button).toBeDisabled()
    await user.click(button)
    fireEvent.mouseDown(dialog)
    expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(false)
    expect(close).not.toHaveBeenCalled()
    rerender(makeSheet(false))
    await user.click(button)
    expect(close).toHaveBeenCalledTimes(1)
  })
})
