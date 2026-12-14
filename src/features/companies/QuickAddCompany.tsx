import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { ErrorMessage } from '@/components/ui/ErrorMessage'
import { userFacingMessage } from '@/lib/errors'
import { APPLICATION_STATUS_LABELS, SELECTION_STATUS_LABELS } from '@/lib/labels'
import { companyNameSchema, useAddCompany, useCompanies, type CompanyListItem } from './api'

const comparableName = (name: string) => name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()

// 企業の簡単登録。同名があれば既存企業に案内するが、同名の別企業の登録は許可する。
export function QuickAddCompany({ onAdded }: { onAdded?: (id: string) => void }) {
  const add = useAddCompany()
  const companies = useCompanies()
  const inputId = useId()
  const warningRef = useRef<HTMLHeadingElement>(null)
  const inFlight = useRef(false)
  const [name, setName] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [checkError, setCheckError] = useState(false)
  const [checking, setChecking] = useState(false)
  const [duplicate, setDuplicate] = useState<{ name: string; companies: CompanyListItem[] } | null>(null)
  const busy = checking || add.isPending

  useLayoutEffect(() => {
    if (duplicate) warningRef.current?.focus()
  }, [duplicate])

  async function saveCompany(candidate: string) {
    try {
      const id = await add.mutateAsync(candidate)
      setName('')
      setDuplicate(null)
      onAdded?.(id)
    } catch {
      // 保存時のエラーは add.isError で表示する
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (inFlight.current || duplicate) return
    const parsed = companyNameSchema.safeParse(name)
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? '入力内容を確認してください')
      return
    }
    inFlight.current = true
    setInputError(null)
    setCheckError(false)
    add.reset()
    setChecking(true)
    try {
      const { data } = await companies.refetch({ throwOnError: true })
      const matches = (data ?? []).filter((company) => comparableName(company.name) === comparableName(parsed.data))
      if (matches.length) setDuplicate({ name: parsed.data, companies: matches })
      else await saveCompany(parsed.data)
    } catch {
      setCheckError(true)
    } finally {
      inFlight.current = false
      setChecking(false)
    }
  }

  async function addSeparateCompany() {
    if (!duplicate || inFlight.current) return
    inFlight.current = true
    try {
      await saveCompany(duplicate.name)
    } finally {
      inFlight.current = false
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-4" noValidate>
      <label htmlFor={inputId} className="text-sm font-semibold">
        企業名
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={inputId}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setInputError(null)
            setCheckError(false)
            setDuplicate(null)
            if (add.isError) add.reset()
          }}
          readOnly={busy}
          maxLength={100}
          placeholder="例: 株式会社サンプル"
          aria-invalid={!!inputError}
          aria-describedby={inputError ? `${inputId}-error` : undefined}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 text-base"
        />
        <Button type="submit" disabled={busy || !!duplicate}>
          {add.isPending ? '追加中…' : checking ? '確認中…' : '追加'}
        </Button>
      </div>
      {inputError && (
        <p id={`${inputId}-error`} className="mt-2 text-sm text-danger">
          {inputError}
        </p>
      )}
      {checkError && (
        <div className="mt-3">
          <ErrorMessage message="同名の企業を確認できませんでした。通信状況を確認して、もう一度お試しください。" />
        </div>
      )}
      {duplicate && (
        <section aria-labelledby={`${inputId}-duplicate`} className="mt-3 rounded-xl border border-line bg-cream p-3">
          <h2 id={`${inputId}-duplicate`} ref={warningRef} tabIndex={-1} className="text-sm font-bold">
            同じ名前の企業が登録されています
          </h2>
          <p className="mt-1 text-sm text-muted">
            すでに登録した企業ならリンクを開いてください。別の会社ならそのまま登録できます。
          </p>
          <ul className="mt-2 divide-y divide-line">
            {duplicate.companies.map((company) => (
              <li key={company.id}>
                <Link
                  to={`/companies/${company.id}`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-x-2 rounded-lg px-2 py-2 text-sm"
                >
                  <span className="min-w-0 break-all font-semibold text-sage-700 underline">{company.name}を開く</span>
                  <span className="text-muted">
                    {SELECTION_STATUS_LABELS[company.selection_status] ??
                      APPLICATION_STATUS_LABELS[company.application_status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="mt-2" disabled={busy} onClick={addSeparateCompany}>
            別企業として登録する
          </Button>
        </section>
      )}
      {add.isError && (
        <div className="mt-3">
          <ErrorMessage message={userFacingMessage(add.error, '保存できませんでした。もう一度お試しください。')} />
        </div>
      )}
    </form>
  )
}
