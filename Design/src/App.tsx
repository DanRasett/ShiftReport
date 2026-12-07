import { useState, type ReactNode } from 'react'

type IconName =
  | 'grid'
  | 'plus'
  | 'report'
  | 'history'
  | 'wallet'
  | 'box'
  | 'users'
  | 'settings'
  | 'logout'
  | 'arrow'
  | 'trend'
  | 'menu'

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
    report: (
      <>
        <path d="M6 3h9l4 4v14H6z" />
        <path d="M15 3v5h5M9 13h6M9 17h5" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    wallet: (
      <>
        <path d="M3 6h16a2 2 0 0 1 2 2v11H3zM3 6l3-3h11v3" />
        <path d="M16 12h5v4h-5a2 2 0 0 1 0-4z" />
      </>
    ),
    box: (
      <>
        <path d="m4 7 8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
      </>
    ),
    logout: <path d="M10 17l5-5-5-5M15 12H3M14 3h7v18h-7" />,
    arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
    trend: <path d="m3 17 6-6 4 4 8-9M15 6h6v6" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

const navigation: { label: string; icon: IconName }[] = [
  { label: 'Обзор', icon: 'grid' },
  { label: 'Сдать смену', icon: 'plus' },
  { label: 'Отчёты', icon: 'report' },
  { label: 'История', icon: 'history' },
  { label: 'Зарплата', icon: 'wallet' },
  { label: 'Товары', icon: 'box' },
  { label: 'Сотрудники', icon: 'users' },
]

const products = [
  ['01', 'Flash', '148', '36 850 ₽'],
  ['02', 'Coca Cola', '95', '19 000 ₽'],
  ['03', 'Чебупели', '55', '8 250 ₽'],
  ['04', 'New Tornado', '51', '7 650 ₽'],
  ['05', 'Adrenaline', '42', '6 300 ₽'],
]

const shifts = [
  { initials: 'ДД', name: 'Денис Докучаев', time: 'Сегодня, 10:42', amount: '12 680 ₽', state: '+ 80 ₽', good: true },
  { initials: 'НХ', name: 'Наиль Хасьянов', time: 'Сегодня, 08:11', amount: '9 230 ₽', state: '− 40 ₽', good: false },
  { initials: 'ТХ', name: 'Тагир Хасьянов', time: 'Вчера, 21:36', amount: '14 920 ₽', state: 'Точно', good: true },
  { initials: 'ОГ', name: 'Омар Габибов', time: 'Вчера, 19:57', amount: '8 876 ₽', state: '− 65 ₽', good: false },
]

const chartPoints = '0,118 52,90 104,101 156,63 208,76 260,37 312,54 364,20 416,34 468,8'

type CategoryTool = 'employee' | 'product' | 'input'

type ShiftCategory = {
  id: number
  title: string
  tools: CategoryTool[]
}

const initialCategories: ShiftCategory[] = [
  { id: 1, title: 'Уборщица', tools: ['employee', 'input'] },
  { id: 2, title: 'Товары под зарплату', tools: ['employee', 'product', 'input'] },
]

function Field({
  label,
  placeholder,
  value,
  type = 'text',
}: {
  label: string
  placeholder?: string
  value?: string
  type?: string
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} placeholder={placeholder} defaultValue={value} />
    </label>
  )
}

function InnerPage({
  active,
  onNotice,
  categories,
  onAddCategory,
  onDeleteCategory,
}: {
  active: string
  onNotice: (message: string) => void
  categories: ShiftCategory[]
  onAddCategory: (title: string, tools: CategoryTool[]) => void
  onDeleteCategory: (id: number) => void
}) {
  const [categoryName, setCategoryName] = useState('')
  const [selectedTools, setSelectedTools] = useState<CategoryTool[]>(['input'])
  const headings: Record<string, [string, string, string]> = {
    'Сдать смену': ['ОТЧЁТ / НОВАЯ СМЕНА', 'Сдать смену', 'Заполните показатели и проверьте итог перед отправкой.'],
    Отчёты: ['АНАЛИТИКА', 'Отчёты', 'Сводные показатели бизнеса за выбранный период.'],
    История: ['АРХИВ', 'История смен', 'Все закрытые смены, расхождения и комментарии.'],
    Зарплата: ['РАСЧЁТЫ', 'Зарплата', 'Начисления сотрудникам за выбранный период.'],
    Товары: ['СКЛАД', 'Инвентаризация', 'Фактические остатки и расхождения по товарам.'],
    Сотрудники: ['КОМАНДА', 'Сотрудники', 'Ставки, роли и параметры расчёта зарплаты.'],
    Настройки: ['КОНФИГУРАЦИЯ', 'Настройки смены', 'Настройте категории и поля формы под рабочий процесс команды.'],
  }
  const [eyebrow, title, subtitle] = headings[active] ?? ['РАЗДЕЛ', active, 'Рабочий раздел системы.']

  function toggleTool(tool: CategoryTool) {
    setSelectedTools((current) =>
      current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool],
    )
  }

  function createCategory() {
    const title = categoryName.trim()
    if (!title || selectedTools.length === 0) {
      onNotice('Укажите название и выберите хотя бы один инструмент')
      return
    }
    onAddCategory(title, selectedTools)
    setCategoryName('')
    setSelectedTools(['input'])
    onNotice(`Категория «${title}» добавлена`)
  }

  return (
    <>
      <section className="page-heading inner-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="date">ПН, 24 НОЯБРЯ</div>
      </section>

      {active === 'Сдать смену' && (
        <div className="form-layout">
          <div className="form-stack">
            <article className="panel form-section">
              <div className="section-number">01</div>
              <div className="section-content">
                <div className="section-title"><h2>Основные данные</h2><span>ОБЯЗАТЕЛЬНО</span></div>
                <div className="fields two-columns">
                  <label className="field">
                    <span>Сотрудник</span>
                    <select defaultValue="Денис Докучаев">
                      <option>Денис Докучаев</option>
                      <option>Наиль Хасьянов</option>
                      <option>Тагир Хасьянов</option>
                    </select>
                  </label>
                  <Field label="Дата смены" type="date" value="2025-11-24" />
                </div>
              </div>
            </article>
            <article className="panel form-section">
              <div className="section-number">02</div>
              <div className="section-content">
                <div className="section-title"><h2>Дэш / терминал</h2><span className="connected"><i /> SMARTSHELL</span></div>
                <div className="fields three-columns">
                  <Field label="Наличные" value="1035" />
                  <Field label="Карта" value="210" />
                  <div className="field-total"><span>ИТОГО</span><strong>1 245 ₽</strong></div>
                </div>
              </div>
            </article>
            <article className="panel form-section">
              <div className="section-number">03</div>
              <div className="section-content">
                <div className="section-title"><h2>Фактическая касса</h2></div>
                <div className="fields three-columns">
                  <Field label="Наличные" placeholder="0" />
                  <Field label="Карта" placeholder="0" />
                  <Field label="Переводы" placeholder="0" />
                </div>
              </div>
            </article>
            <article className="panel form-section">
              <div className="section-number">04</div>
              <div className="section-content">
                <div className="section-title"><h2>Расходы и удержания</h2><button onClick={() => onNotice('Добавлена строка расхода')}>+ Добавить</button></div>
                <div className="expense-row">
                  <Field label="Категория" value="Товар под зарплату" />
                  <Field label="Комментарий" value="Adrenaline × 1" />
                  <Field label="Сумма" value="150" />
                  <button aria-label="Удалить строку">×</button>
                </div>
              </div>
            </article>
            {categories.map((category, index) => (
              <article className="panel form-section custom-form-section" key={category.id}>
                <div className="section-number">{String(index + 5).padStart(2, '0')}</div>
                <div className="section-content">
                  <div className="section-title">
                    <h2>{category.title}</h2>
                    <span>СВОЯ КАТЕГОРИЯ</span>
                  </div>
                  <div className={`fields custom-tools tools-${category.tools.length}`}>
                    {category.tools.includes('employee') && (
                      <label className="field">
                        <span>Сотрудник</span>
                        <select defaultValue="">
                          <option value="" disabled>Выберите сотрудника</option>
                          <option>Денис Докучаев</option>
                          <option>Наиль Хасьянов</option>
                          <option>Тагир Хасьянов</option>
                        </select>
                      </label>
                    )}
                    {category.tools.includes('product') && (
                      <label className="field">
                        <span>Товар</span>
                        <select defaultValue="">
                          <option value="" disabled>Выберите товар</option>
                          <option>Adrenaline</option>
                          <option>Flash</option>
                          <option>Coca Cola</option>
                        </select>
                      </label>
                    )}
                    {category.tools.includes('input') && <Field label="Поле ввода" placeholder="Введите значение" />}
                  </div>
                </div>
              </article>
            ))}
          </div>
          <aside className="panel summary-panel">
            <p className="eyebrow">ИТОГ СМЕНЫ</p>
            <h2>Предварительный расчёт</h2>
            <div className="summary-lines">
              <div><span>Выручка</span><strong>1 245 ₽</strong></div>
              <div><span>2% от факта</span><strong>0 ₽</strong></div>
              <div><span>Расходы</span><strong>− 150 ₽</strong></div>
              <div className="danger"><span>Недосдача</span><strong>− 1 245 ₽</strong></div>
            </div>
            <div className="summary-total"><span>К сдаче</span><strong>− 1 395 ₽</strong></div>
            <button className="wide-action" onClick={() => onNotice('Отчёт сохранён и отправлен')}>Отправить отчёт</button>
            <p className="helper">После отправки отчёт появится в истории смен.</p>
          </aside>
        </div>
      )}

      {active === 'Отчёты' && (
        <>
          <div className="filter-bar">
            <div><span>ПЕРИОД</span><strong>01.11.2025 — 24.11.2025</strong></div>
            <div><span>СОТРУДНИК</span><strong>Все сотрудники</strong></div>
            <button onClick={() => onNotice('Отчёт выгружен в Excel')}>Выгрузить Excel</button>
          </div>
          <section className="report-metrics">
            {[
              ['ВЫРУЧКА', '584 920 ₽', '+ 8,4%', true],
              ['СРЕДНИЙ ЧЕК', '1 842 ₽', '+ 3,1%', true],
              ['СМЕН ЗАКРЫТО', '84', '6 с недостачей', false],
              ['РАСХОЖДЕНИЯ', '− 2 680 ₽', '0,46% выручки', false],
            ].map(([label, value, meta, good]) => (
              <article className="stat-card" key={String(label)}>
                <div className="stat-top"><span>{label}</span><small>↗</small></div>
                <strong>{value}</strong>
                <p className={good ? 'positive' : ''}>{meta}</p>
              </article>
            ))}
          </section>
          <div className="reports-grid">
            <article className="panel report-chart">
              <div className="panel-header"><div><p className="eyebrow">ДИНАМИКА</p><h2>Выручка по дням</h2></div><span className="muted">24 ДНЯ</span></div>
              <div className="bars">
                {[42, 68, 53, 78, 61, 84, 74, 92, 65, 88, 70, 100].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }}><span>{index % 3 === 0 ? `${index + 1}.11` : ''}</span></i>
                ))}
              </div>
            </article>
            <article className="panel">
              <div className="panel-header"><div><p className="eyebrow">СТРУКТУРА</p><h2>Тип оплаты</h2></div></div>
              <div className="payment-donut"><div><strong>584 920 ₽</strong><span>ВСЕГО</span></div></div>
              <div className="payment-legend"><div><i /><span>Наличные</span><strong>52,7%</strong></div><div><i /><span>Безналичные</span><strong>47,3%</strong></div></div>
            </article>
          </div>
        </>
      )}

      {active === 'История' && (
        <article className="panel data-panel">
          <div className="table-tools">
            <div className="search-box">⌕ <input aria-label="Поиск" placeholder="Поиск по сотруднику" /></div>
            <div className="segmented"><button className="active">Все</button><button>С расхождением</button></div>
          </div>
          <div className="data-table history-table">
            <div className="table-row table-head"><span>ДАТА / ВРЕМЯ</span><span>СОТРУДНИК</span><span>ВЫРУЧКА</span><span>РАСХОЖДЕНИЕ</span><span>СТАТУС</span><span /></div>
            {[
              ['24.11 · 10:42', 'Денис Докучаев', '12 680 ₽', '+ 80 ₽', 'Закрыта'],
              ['24.11 · 08:11', 'Наиль Хасьянов', '9 230 ₽', '− 40 ₽', 'Закрыта'],
              ['23.11 · 21:36', 'Тагир Хасьянов', '14 920 ₽', 'Точно', 'Закрыта'],
              ['23.11 · 19:57', 'Омар Габибов', '8 876 ₽', '− 65 ₽', 'Закрыта'],
              ['22.11 · 22:10', 'Кирилл Кудрявцев', '11 340 ₽', '+ 20 ₽', 'Закрыта'],
              ['22.11 · 09:03', 'Олег Швыряев', '6 095 ₽', '+ 10 ₽', 'Закрыта'],
            ].map((row) => (
              <button className="table-row" key={row[0]} onClick={() => onNotice(`Открыт отчёт: ${row[1]}`)}>
                {row.map((cell, index) => <span key={cell} className={index === 3 ? (cell.startsWith('−') ? 'negative' : 'positive') : ''}>{cell}</span>)}
                <span>→</span>
              </button>
            ))}
          </div>
          <div className="pagination"><span>Показано 6 из 200 смен</span><div><button>←</button><button className="active">1</button><button>2</button><button>3</button><button>→</button></div></div>
        </article>
      )}

      {active === 'Зарплата' && (
        <>
          <div className="filter-bar payroll-filter">
            <Field label="Начало периода" type="date" value="2025-11-01" />
            <Field label="Конец периода" type="date" value="2025-11-24" />
            <button onClick={() => onNotice('Зарплата пересчитана')}>Рассчитать</button>
          </div>
          <section className="payroll-summary">
            <div><span>СОТРУДНИКОВ</span><strong>7</strong></div><div><span>СМЕН</span><strong>84</strong></div><div><span>К ВЫПЛАТЕ</span><strong>15 586 ₽</strong></div>
          </section>
          <div className="employee-pay-grid">
            {[
              ['НХ', 'Наиль Хасьянов', '1 500 ₽', '6 000 ₽', '+ 981 ₽', '6 981 ₽'],
              ['ТХ', 'Тагир Хасьянов', '1 500 ₽', '6 000 ₽', '+ 522 ₽', '6 522 ₽'],
              ['ОГ', 'Омар Габибов', '1 400 ₽', '5 600 ₽', '+ 550 ₽', '− 3 915 ₽'],
              ['ОШ', 'Олег Швыряев', '1 600 ₽', '8 000 ₽', '+ 684 ₽', '4 189 ₽'],
              ['ДД', 'Денис Докучаев', '2 000 ₽', '6 000 ₽', '+ 120 ₽', '4 892 ₽'],
              ['КК', 'Кирилл Кудрявцев', '1 700 ₽', '5 100 ₽', '+ 662 ₽', '4 142 ₽'],
            ].map(([initials, name, rate, base, bonus, total]) => (
              <article className="panel pay-card" key={name}>
                <div className="pay-person"><span>{initials}</span><div><strong>{name}</strong><small>ОПЕРАТОР</small></div><button onClick={() => onNotice(`Открыт расчёт: ${name}`)}>→</button></div>
                <div className="pay-lines"><div><span>Ставка</span><strong>{rate}</strong></div><div><span>Базовая часть</span><strong>{base}</strong></div><div><span>Премия</span><strong className="positive">{bonus}</strong></div></div>
                <div className="pay-total"><span>К выплате</span><strong className={total.startsWith('−') ? 'negative' : ''}>{total}</strong></div>
              </article>
            ))}
          </div>
          <button className="pay-all" onClick={() => onNotice('Ведомость подготовлена к выплате')}>Выплатить зарплату — 15 586 ₽</button>
        </>
      )}

      {active === 'Товары' && (
        <article className="panel data-panel">
          <div className="table-tools">
            <div className="search-box">⌕ <input aria-label="Поиск товара" placeholder="Найти товар" /></div>
            <button className="wide-action compact" onClick={() => onNotice('Остатки обновлены')}>Обновить остатки</button>
          </div>
          <div className="inventory-head"><span>ТОВАР</span><span>В СИСТЕМЕ</span><span>ФАКТ</span><span>РАСХОЖДЕНИЕ</span></div>
          {[
            ['Adrenaline', '20', '20'], ['Burn', '39', '38'], ['Coca Cola', '26', '26'], ['Flash', '166', '164'],
            ['Kinzа', '31', '31'], ['LitEnergy', '35', '35'], ['New Tornado', '76', '74'], ['Чебупели', '42', '42'],
          ].map(([name, system, fact]) => {
            const difference = Number(fact) - Number(system)
            return <div className="inventory-row" key={name}><strong>{name}</strong><span>{system} шт</span><input aria-label={`Фактический остаток ${name}`} defaultValue={fact} /><span className={difference < 0 ? 'negative' : 'positive'}>{difference === 0 ? 'Точно' : `${difference} шт`}</span></div>
          })}
          <div className="inventory-footer"><span>Проверено 8 товаров</span><strong className="negative">Расхождение: − 5 шт</strong><button onClick={() => onNotice('Инвентаризация сохранена')}>Сохранить проверку</button></div>
        </article>
      )}

      {active === 'Сотрудники' && (
        <>
          <div className="team-toolbar"><div><span>ВСЕГО В КОМАНДЕ</span><strong>12 сотрудников</strong></div><button onClick={() => onNotice('Форма нового сотрудника открыта')}>+ Добавить сотрудника</button></div>
          <div className="staff-grid">
            {[
              ['ДД', 'Денис Докучаев', 'Оператор', '2 000'], ['НХ', 'Наиль Хасьянов', 'Оператор', '1 500'],
              ['ТХ', 'Тагир Хасьянов', 'Оператор', '1 500'], ['КК', 'Кирилл Кудрявцев', 'Оператор', '1 700'],
              ['ОШ', 'Олег Швыряев', 'Оператор', '1 600'], ['ОГ', 'Омар Габибов', 'Старший оператор', '1 400'],
            ].map(([initials, name, role, rate], index) => (
              <article className="panel staff-card" key={name}>
                <div className="staff-top"><span>{initials}</span><i className={index < 5 ? 'online' : ''} /></div>
                <h2>{name}</h2><p>{role}</p>
                <div className="staff-rate"><span>БАЗОВАЯ СТАВКА</span><strong>{rate} ₽</strong></div>
                <div className="staff-options"><span><i className="toggle on" /> Процент</span><span><i className={`toggle ${index === 5 ? '' : 'on'}`} /> Зарплата</span></div>
                <button onClick={() => onNotice(`Настройки сохранены: ${name}`)}>Настроить</button>
              </article>
            ))}
          </div>
        </>
      )}

      {active === 'Настройки' && (
        <div className="settings-layout">
          <section className="panel category-list-panel">
            <div className="settings-section-head">
              <div>
                <span className="settings-index">01</span>
                <div><h2>Категории формы</h2><p>Блоки появятся во вкладке «Сдать смену».</p></div>
              </div>
              <span className="category-count">{categories.length} КАТЕГОРИИ</span>
            </div>
            <div className="category-list">
              {categories.map((category, index) => (
                <article className="category-card" key={category.id}>
                  <div className="category-order">{String(index + 1).padStart(2, '0')}</div>
                  <div className="category-info">
                    <strong>{category.title}</strong>
                    <div>
                      {category.tools.map((tool) => (
                        <span className="tool-tag" key={tool}>
                          {tool === 'employee' ? 'Сотрудник' : tool === 'product' ? 'Товар' : 'Поле ввода'}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    className="delete-category"
                    aria-label={`Удалить категорию ${category.title}`}
                    onClick={() => {
                      onDeleteCategory(category.id)
                      onNotice(`Категория «${category.title}» удалена`)
                    }}
                  >
                    Удалить
                  </button>
                </article>
              ))}
              {categories.length === 0 && (
                <div className="empty-categories">
                  <strong>Категорий пока нет</strong>
                  <span>Создайте первую категорию в конструкторе справа.</span>
                </div>
              )}
            </div>
          </section>

          <aside className="panel category-builder">
            <p className="eyebrow">НОВАЯ КАТЕГОРИЯ</p>
            <h2>Соберите блок формы</h2>
            <p className="builder-description">Задайте название и отметьте инструменты, которые понадобятся сотруднику.</p>

            <label className="builder-name">
              <span>НАЗВАНИЕ</span>
              <input
                value={categoryName}
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="Например, Штраф"
              />
            </label>

            <div className="tool-picker">
              <span className="picker-label">ИНСТРУМЕНТЫ</span>
              <button
                className={selectedTools.includes('employee') ? 'selected' : ''}
                onClick={() => toggleTool('employee')}
              >
                <i className="tool-icon">С</i>
                <span><strong>Выбор сотрудника</strong><small>Список из команды</small></span>
                <b>{selectedTools.includes('employee') ? '✓' : '+'}</b>
              </button>
              <button
                className={selectedTools.includes('product') ? 'selected' : ''}
                onClick={() => toggleTool('product')}
              >
                <i className="tool-icon">Т</i>
                <span><strong>Выбор товара</strong><small>Список из инвентаризации</small></span>
                <b>{selectedTools.includes('product') ? '✓' : '+'}</b>
              </button>
              <button
                className={selectedTools.includes('input') ? 'selected' : ''}
                onClick={() => toggleTool('input')}
              >
                <i className="tool-icon">Aa</i>
                <span><strong>Поле для ввода</strong><small>Текст или числовое значение</small></span>
                <b>{selectedTools.includes('input') ? '✓' : '+'}</b>
              </button>
            </div>

            <div className="category-preview">
              <span>ПРЕДПРОСМОТР</span>
              <strong>{categoryName || 'Название категории'}</strong>
              <small>{selectedTools.length ? `${selectedTools.length} инструмента` : 'Инструменты не выбраны'}</small>
            </div>

            <button className="wide-action" onClick={createCategory}>Добавить категорию</button>
          </aside>
        </div>
      )}
    </>
  )
}

export default function App() {
  const [active, setActive] = useState('Обзор')
  const [period, setPeriod] = useState('7 дней')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [categories, setCategories] = useState<ShiftCategory[]>(initialCategories)

  function chooseSection(label: string) {
    setActive(label)
    setMenuOpen(false)
    if (label !== 'Обзор') setNotice(`Раздел «${label}» выбран`)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <strong>SHIFT REPORT</strong>
            <span>РАБОЧАЯ СИСТЕМА</span>
          </div>
        </div>

        <nav className="nav" aria-label="Основная навигация">
          <span className="nav-caption">РАБОТА</span>
          {navigation.map((item) => (
            <button
              className={active === item.label ? 'active' : ''}
              key={item.label}
              onClick={() => chooseSection(item.label)}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.label === 'Сдать смену' && <i>+</i>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className={active === 'Настройки' ? 'active' : ''} onClick={() => chooseSection('Настройки')}>
            <Icon name="settings" size={19} />
            Настройки
          </button>
          <div className="profile">
            <div className="avatar">АП</div>
            <div>
              <strong>Алексей Петров</strong>
              <span>Администратор</span>
            </div>
            <button aria-label="Выйти" onClick={() => setNotice('Выход из системы')}>
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>

      {menuOpen && <button className="backdrop" aria-label="Закрыть меню" onClick={() => setMenuOpen(false)} />}

      <main>
        <header className="topbar">
          <button className="menu-button" aria-label="Открыть меню" onClick={() => setMenuOpen(true)}>
            <Icon name="menu" />
          </button>
          <div className="mobile-brand">SHIFT REPORT</div>
          <div className="status"><span /> СИСТЕМА РАБОТАЕТ</div>
          <button className="primary-action" onClick={() => chooseSection('Сдать смену')}>
            <Icon name="plus" size={18} />
            Новая смена
          </button>
        </header>

        <div className="content">
          {active === 'Обзор' ? (
          <>
          <section className="page-heading">
            <div>
              <p className="eyebrow">КОНТРОЛЬ СМЕН</p>
              <h1>{active === 'Обзор' ? 'Рабочий обзор' : active}</h1>
              <p>Выручка, смены и команда — всё важное на одном экране.</p>
            </div>
            <div className="date">ПН, 24 НОЯБРЯ</div>
          </section>

          <section className="stats-grid" aria-label="Ключевые показатели">
            <article className="stat-card main-stat">
              <div className="stat-top"><span>ОБЩАЯ ВЫРУЧКА</span><small>01</small></div>
              <strong>1 338 579 <em>₽</em></strong>
              <div className="change"><Icon name="trend" size={15} /> 12,4% к прошлому месяцу</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>НАЛИЧНЫЕ</span><small>02</small></div>
              <strong>704 825 <em>₽</em></strong>
              <p>52,7% от выручки</p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>БЕЗНАЛИЧНЫЕ</span><small>03</small></div>
              <strong>613 254 <em>₽</em></strong>
              <p>45,8% от выручки</p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>УБОРКА</span><small>04</small></div>
              <strong>20 500 <em>₽</em></strong>
              <p>За текущий период</p>
            </article>
          </section>

          <section className="dashboard-grid">
            <article className="panel revenue-panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">АКТИВНОСТЬ</p>
                  <h2>Динамика выручки</h2>
                </div>
                <div className="segmented">
                  {['7 дней', '30 дней', 'Год'].map((item) => (
                    <button key={item} className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <div className="chart-summary">
                <strong>{period === '7 дней' ? '140 314' : period === '30 дней' ? '584 920' : '6 782 440'} ₽</strong>
                <span><i /> выручка</span>
              </div>
              <div className="chart">
                <div className="chart-lines"><i /><i /><i /><i /></div>
                <svg viewBox="0 0 468 130" preserveAspectRatio="none" aria-label="График выручки">
                  <defs>
                    <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#b7ff22" stopOpacity=".22" />
                      <stop offset="100%" stopColor="#b7ff22" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={`M${chartPoints} L468,130 L0,130 Z`} fill="url(#area)" />
                  <polyline points={chartPoints} fill="none" stroke="#b7ff22" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  <circle cx="364" cy="20" r="4" fill="#090b09" stroke="#b7ff22" strokeWidth="2" />
                </svg>
                <div className="chart-labels"><span>18 ноя</span><span>20 ноя</span><span>22 ноя</span><span>24 ноя</span></div>
              </div>
            </article>

            <article className="panel shifts-panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">ПОСЛЕДНИЕ</p>
                  <h2>Закрытые смены</h2>
                </div>
                <button className="text-action" onClick={() => chooseSection('История')}>Все смены <Icon name="arrow" size={15} /></button>
              </div>
              <div className="shift-list">
                {shifts.map((shift) => (
                  <button key={`${shift.name}-${shift.time}`} onClick={() => setNotice(`Открыта смена: ${shift.name}`)}>
                    <span className="shift-avatar">{shift.initials}</span>
                    <span className="shift-person"><strong>{shift.name}</strong><small>{shift.time}</small></span>
                    <span className="shift-amount"><strong>{shift.amount}</strong><small className={shift.good ? 'positive' : 'negative'}>{shift.state}</small></span>
                    <Icon name="arrow" size={15} />
                  </button>
                ))}
              </div>
            </article>

            <article className="panel products-panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">ТОВАРЫ</p>
                  <h2>Лидеры продаж</h2>
                </div>
                <button className="text-action" onClick={() => chooseSection('Товары')}>Инвентаризация <Icon name="arrow" size={15} /></button>
              </div>
              <div className="product-head"><span>ТОВАР</span><span>ПРОДАНО</span><span>СУММА</span></div>
              {products.map(([number, name, count, sum]) => (
                <div className="product-row" key={name}>
                  <span className="rank">{number}</span>
                  <strong>{name}</strong>
                  <span>{count} шт</span>
                  <span>{sum}</span>
                </div>
              ))}
            </article>

            <article className="panel team-panel">
              <div className="panel-header">
                <div>
                  <p className="eyebrow">КОМАНДА</p>
                  <h2>Смены сотрудников</h2>
                </div>
                <span className="muted">7 человек</span>
              </div>
              {[
                ['Денис Докучаев', 54, 100],
                ['Наиль Хасьянов', 48, 89],
                ['Тагир Хасьянов', 32, 59],
                ['Кирилл Кудрявцев', 30, 55],
                ['Олег Швыряев', 20, 37],
              ].map(([name, count, width], index) => (
                <div className="team-row" key={String(name)}>
                  <span className="rank">0{index + 1}</span>
                  <strong>{name}</strong>
                  <div className="bar"><i style={{ width: `${width}%` }} /></div>
                  <span>{count} смен</span>
                </div>
              ))}
            </article>
          </section>
          </>
          ) : (
            <InnerPage
              active={active}
              onNotice={setNotice}
              categories={categories}
              onAddCategory={(title, tools) =>
                setCategories((current) => [...current, { id: Date.now(), title, tools }])
              }
              onDeleteCategory={(id) =>
                setCategories((current) => current.filter((category) => category.id !== id))
              }
            />
          )}
        </div>
      </main>

      {notice && (
        <div className="toast" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice('')}>Закрыть</button>
        </div>
      )}
    </div>
  )
}
