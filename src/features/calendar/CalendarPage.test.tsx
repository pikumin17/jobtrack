import { act, fireEvent, render, screen } from '@testing-library/react'
import type { CalendarEntry } from '@/lib/calendar'
import { CalendarPage } from './CalendarPage'

const save = vi.fn()
vi.mock('@/features/companies/api', () => ({ useCompanies: () => ({ data: [] }) }))
vi.mock('./EntryList', () => ({
  EntryList: ({ entries }: { entries: CalendarEntry[] }) => (
    <>
      {entries.map((e) => (
        <p key={e.source_id}>{e.title}</p>
      ))}
    </>
  ),
}))
vi.mock('./api', () => {
  const mutation = () => ({ mutateAsync: save })
  return {
    useCalendarItems: () => ({ data: [] }),
    useAddEvent: mutation,
    useUpdateEvent: mutation,
    useDeleteEvent: mutation,
    useAddTask: mutation,
    useUpdateTask: mutation,
    useDeleteTask: mutation,
    useTasks: () => ({
      data: Array.from({ length: 21 }, (_, i) => ({
        id: String(i),
        title: '完了' + i,
        company_id: null,
        due_at: null,
        due_date: i === 20 ? '2026-01-01' : null,
        completed_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString(),
      })),
    }),
  }
})
const input = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (text: string) => fireEvent.click(screen.getByText(text))

beforeEach(() => {
  save.mockReset()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2028-01-31T14:59:59.900Z'))
})
afterEach(() => {
  vi.useRealTimers()
})

it('JSTの月替わりとタブ復帰時に今日を更新する', () => {
  render(<CalendarPage />)
  expect(screen.getByText('2028年1月')).toBeInTheDocument()
  act(() => {
    vi.advanceTimersByTime(110)
  })
  expect(screen.getByText('2028年2月')).toBeInTheDocument()
  vi.setSystemTime(new Date('2028-02-29T15:00:01Z'))
  act(() => {
    window.dispatchEvent(new Event('pageshow'))
  })
  expect(screen.getByText('2028年3月')).toBeInTheDocument()
})

it('月末の移動と終日切替でも予定の日時と長さを保ち、JSTで保存する', async () => {
  render(<CalendarPage />)
  fireEvent.click(screen.getByLabelText('次の月'))
  click('予定を追加')
  expect(screen.getByLabelText('開始日時')).toHaveValue('2028-02-29T10:00')
  input('名前', '説明会')
  input('開始日時', '2028-02-25T23:00')
  input('終了日時（任意）', '2028-02-26T01:00')
  click('終日')
  expect(screen.getByLabelText('日付')).toHaveValue('2028-02-25')
  input('日付', '2028-02-29')
  click('終日')
  await act(async () => {
    click('保存')
  })
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ starts_at: '2028-02-29T14:00:00.000Z', ends_at: '2028-02-29T16:00:00.000Z' }),
  )
})

it('タスクは最初は期日なし。選択した日は引き継ぎ、時刻の切替で入力内容を失わない', async () => {
  render(<CalendarPage />)
  click('タスクを追加')
  expect(screen.getByLabelText('なし')).toBeChecked()
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  fireEvent.click(screen.getByLabelText('次の月'))
  click('タスクを追加')
  expect(screen.getByLabelText('期日')).toHaveValue('2028-02-29')
  input('やること', 'ES')
  click('時刻まで')
  input('期日', '2028-02-29T14:25')
  click('日付だけ')
  input('期日', '2028-02-28')
  click('なし')
  click('時刻まで')
  expect(screen.getByLabelText('期日')).toHaveValue('2028-02-28T14:25')
  await act(async () => {
    click('保存')
  })
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ due_at: '2028-02-28T05:25:00.000Z', due_date: null }))
})

it('完了履歴は期日ではなく完了順に並べ、21件目も表示できる', () => {
  render(<CalendarPage />)
  click('タスク')
  click('完了したタスク（21件）')
  expect(screen.getAllByText(/^完了\d+$/)[0]).toHaveTextContent('完了20')
  expect(screen.queryByText('完了0')).not.toBeInTheDocument()
  click('さらに表示（残り1件）')
  expect(screen.getByText('完了0')).toBeInTheDocument()
})
