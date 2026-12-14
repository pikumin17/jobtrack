import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { QuickAddCompany } from './QuickAddCompany'

const { list, insert } = vi.hoisted(() => ({ list: vi.fn(), insert: vi.fn() }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ is: () => ({ order: list }) }),
      insert,
    }),
  },
}))

function renderForm() {
  const user = userEvent.setup()
  const onAdded = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <QuickAddCompany onAdded={onAdded} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return { user, onAdded, input: screen.getByLabelText('企業名') }
}

async function submitName(name: string, form = renderForm()) {
  await form.user.type(form.input, name)
  await form.user.click(screen.getByRole('button', { name: '追加' }))
  return form
}

const existing = { id: 'a', name: 'ABC 商事', application_status: 'applied', selection_status: 'in_progress' }

beforeEach(() => {
  list.mockReset().mockResolvedValue({ data: [existing], error: null })
  insert.mockReset().mockReturnValue({ select: () => ({ single: async () => ({ data: { id: 'new' }, error: null }) }) })
})

it('同名・全角半角や英字の大小だけ違う企業を見つけ、勝手に追加しない', async () => {
  const { user } = await submitName('ａｂｃ　商事')
  const heading = await screen.findByRole('heading', { name: '同じ名前の企業が登録されています' })
  expect(heading).toHaveFocus()
  expect(screen.getByRole('link', { name: /ABC 商事を開く/ })).toHaveAttribute('href', '/companies/a')
  expect(screen.getByRole('button', { name: '追加' })).toBeDisabled()
  await user.keyboard('{Enter}')
  expect(insert).not.toHaveBeenCalled()
})

it('別企業として明示的に選んだ場合だけ、入力した名前で保存する', async () => {
  const { user, onAdded } = await submitName('abc 商事')
  await user.click(await screen.findByRole('button', { name: '別企業として登録する' }))
  await waitFor(() => expect(onAdded).toHaveBeenCalledWith('new'))
  expect(insert).toHaveBeenCalledExactlyOnceWith({ name: 'abc 商事' })
})

it('重複警告後に名前を変えると、通常の追加に戻る', async () => {
  const { user, input, onAdded } = await submitName('ABC 商事')
  await screen.findByRole('heading', { name: '同じ名前の企業が登録されています' })
  await user.clear(input)
  await user.type(input, 'ABC 工業')
  expect(screen.queryByRole('button', { name: '別企業として登録する' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '追加' }))
  await waitFor(() => expect(onAdded).toHaveBeenCalledWith('new'))
  expect(insert).toHaveBeenCalledExactlyOnceWith({ name: 'ABC 工業' })
})

it('最新の同名確認に失敗したときは登録せず再試行を案内する', async () => {
  list.mockResolvedValue({ data: null, error: { message: 'network error' } })
  await submitName('候補企業')
  expect(await screen.findByText(/同名の企業を確認できませんでした/)).toBeInTheDocument()
  expect(insert).not.toHaveBeenCalled()
})
