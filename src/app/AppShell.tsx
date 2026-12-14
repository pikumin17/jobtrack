import { useLayoutEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { Logo } from '@/components/ui/Logo'
import { navItems } from './nav'

export function AppShell() {
  const main = useRef<HTMLElement>(null)
  const { pathname, hash } = useLocation()
  const navigation = useNavigationType()

  // 詳細や他のタブを開くときは先頭へ。戻る・進むとページ内リンクの位置はブラウザに任せる。
  useLayoutEffect(() => {
    if (navigation === 'POP' || hash) return
    main.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname, hash, navigation])

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface px-3 py-5 md:flex">
        <div className="mb-6 flex items-center gap-2 px-3">
          <Logo />
          <span className="text-lg font-bold">JobTrack</span>
        </div>
        <nav aria-label="メインメニュー" className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold ${
                  isActive ? 'bg-sage-100 text-sage-800' : 'text-muted hover:bg-sage-100'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main
        ref={main}
        tabIndex={-1}
        className="mx-auto w-full min-w-0 max-w-3xl flex-1 px-4 pt-6 pb-[calc(5rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pb-10"
      >
        <Outlet />
      </main>

      <nav
        aria-label="メインメニュー"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                isActive
                  ? 'bg-sage-100 text-sage-800 before:absolute before:inset-x-1/4 before:top-0 before:h-1 before:rounded-b-full before:bg-sage-700'
                  : 'text-muted'
              }`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
