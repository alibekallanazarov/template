import { configure } from 'vitest-browser-react/pure'

// Стили приложения: компоненты отрисовываются как в приложении. Это только CSS, поэтому импорт статический.
import './src/app/styles'

// Компоненты рендерятся в StrictMode, как в приложении: React дважды вызывает эффекты и находит
// побочные эффекты без очистки (https://vitest.dev/api/browser/react).
configure({ reactStrictMode: true })
