import { Link } from '@tanstack/react-router'

export function NotFoundPage() {
  return (
    <main className="flex flex-1 items-center">
      <section className="flex grow justify-center text-center">
        {/* Отступы как у ErrorPage: заголовок и действие — разные группы (24px). */}
        <div className="flex flex-col items-center gap-6">
          <h1>Not Found Page</h1>
          {/* Страница показывается в корне вместо всех экранов: ссылка ведёт с неё на главный экран. */}
          <Link to="/">Go to home page</Link>
        </div>
      </section>
    </main>
  )
}
