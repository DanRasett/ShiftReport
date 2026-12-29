import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { calculateShift } from '../utils/calculations'
import { getHistory, getWorkersWithSettings, getLatestInventoryCheck, saveInventoryCheck, saveReport } from '../utils/storage'
import { getCustomShiftFields, getCustomShiftItems, getCustomShiftTotal, saveCustomShiftItems, type CustomShiftField, type CustomShiftTool } from '../utils/settings'
import type { SavedReport } from '../types'
import { getGoodsData, getGoodsWithPrices, getShiftData } from '../utils/smartshell'
import { useAuth } from '../utils/AuthContext'
import { getReportText } from '../utils/export'
import './design.css'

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

function getPaginationItems(currentPage: number, pageCount: number): Array<number | string> {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1)

  const pages = new Set<number>([1, pageCount, currentPage - 1, currentPage, currentPage + 1])
  if (currentPage <= 4) [2, 3, 4, 5].forEach((page) => pages.add(page))
  if (currentPage >= pageCount - 3) [pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1].forEach((page) => pages.add(page))

  const sortedPages = Array.from(pages).filter((page) => page >= 1 && page <= pageCount).sort((a, b) => a - b)
  const result: Array<number | string> = []
  sortedPages.forEach((page, index) => {
    if (index > 0 && page - sortedPages[index - 1] > 1) result.push(`ellipsis-${page}`)
    result.push(page)
  })
  return result
}

async function copyReportText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }

    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    textarea.remove()
    return copied
  } catch (error) {
    console.warn('Не удалось скопировать отчёт в буфер обмена', error)
    return false
  }
}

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
  fields?: CustomShiftField[]
  hiddenByDefault?: boolean
}

type ProductOption = {
  id: string
  title: string
  cost: number
}

type GoodsTakenGroup = {
  id: string
  workerName: string
  products: string[]
  quantities: Record<string, string>
  values: Record<string, string>
}

const getTodayDateInputValue = () => {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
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
  onChange,
}: {
  label: string
  placeholder?: string
  value?: string
  type?: string
  onChange?: (value: string) => void
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        placeholder={placeholder}
        defaultValue={onChange ? undefined : value}
        value={onChange ? value ?? '' : undefined}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
    </label>
  )
}

function InnerPage({
  active,
  isLoggedIn,
  onNotice,
  categories,
  onAddCategory,
  onDeleteCategory,
  workers,
  goods,
  goodsCatalog,
  reports,
  inventoryFacts,
  onInventoryFactChange,
  onInventorySave,
  onShiftSaved,
  onReorderCategories,
  onToggleCategoryHidden,
  workersLoadError,
  currentUserName,
}: {
  active: string
  isLoggedIn: boolean
  onNotice: (message: string) => void
  categories: ShiftCategory[]
  onAddCategory: (title: string, tools: CategoryTool[], fields: CustomShiftField[], editingId?: number) => void
  onDeleteCategory: (id: number) => void
  workers: any[]
  goods: any[]
  goodsCatalog: ProductOption[]
  reports: SavedReport[]
  inventoryFacts: Record<string, string>
  onInventoryFactChange: (id: string, value: string) => void
  onInventorySave: () => Promise<void>
  onShiftSaved: (report: SavedReport) => void
  onReorderCategories: (categories: ShiftCategory[]) => void
  onToggleCategoryHidden: (categoryId: number, hidden: boolean) => void
  workersLoadError: string
  currentUserName: string
}) {
  const [categoryName, setCategoryName] = useState('')
  const [selectedTools, setSelectedTools] = useState<CategoryTool[]>(['input'])
  const [inputLabels, setInputLabels] = useState([''])
  const [inputTypes, setInputTypes] = useState<Array<'text' | 'number'>>(['text'])
  const [inputTotals, setInputTotals] = useState<boolean[]>([false])
  const [employeeMultiple, setEmployeeMultiple] = useState(false)
  const [customValues, setCustomValues] = useState<Record<string, string>>({})
  const [customQuantities, setCustomQuantities] = useState<Record<string, string>>({})
  const [customProductSelections, setCustomProductSelections] = useState<Record<string, string[]>>({})
  const [goodsTakenGroups, setGoodsTakenGroups] = useState<Record<string, GoodsTakenGroup[]>>({})
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set())
  const [openProductDropdown, setOpenProductDropdown] = useState<string | null>(null)
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false)
  const [selectedReport, setSelectedReport] = useState<SavedReport | null>(null)
  const [historyFilter, setHistoryFilter] = useState<'all' | 'differences'>('all')
  const [historySearch, setHistorySearch] = useState('')
  const [historyPage, setHistoryPage] = useState(1)
  const [draftLoaded, setDraftLoaded] = useState(false)
  const historyPageSize = 12
  const [shiftForm, setShiftForm] = useState({
    workerName: '',
    shiftDate: getTodayDateInputValue(),
    dashCash: '',
    dashCashless: '',
    factCash: '',
    factCashless: '',
    transfers: '',
  })

  useEffect(() => {
    try {
      const savedDraft = window.localStorage.getItem('shift-report-draft')
      if (savedDraft) {
        const draft = JSON.parse(savedDraft)
        if (draft.shiftForm) setShiftForm((current) => ({ ...current, ...draft.shiftForm }))
        if (draft.customValues) setCustomValues(draft.customValues)
        if (draft.customQuantities) setCustomQuantities(draft.customQuantities)
        if (draft.customProductSelections) setCustomProductSelections(draft.customProductSelections)
        if (draft.goodsTakenGroups) setGoodsTakenGroups(draft.goodsTakenGroups)
      }
    } catch (error) {
      console.warn('Не удалось загрузить черновик смены', error)
    } finally {
      setDraftLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!draftLoaded) return
    try {
      window.localStorage.setItem('shift-report-draft', JSON.stringify({
        shiftForm,
        customValues,
        customQuantities,
        customProductSelections,
        goodsTakenGroups,
      }))
    } catch (error) {
      console.warn('Не удалось сохранить черновик смены', error)
    }
  }, [draftLoaded, shiftForm, customValues, customQuantities, customProductSelections, goodsTakenGroups])
  useEffect(() => {
    if (currentUserName) {
      setShiftForm((current) => ({ ...current, workerName: currentUserName }))
    }
  }, [currentUserName])

  useEffect(() => {
    if (!isLoggedIn) return

    let cancelled = false
    const loadDash = async () => {
      try {
        const data = await getShiftData()
        if (cancelled || !data) return
        setShiftForm((current) => ({
          ...current,
          dashCash: String(data.cash),
          dashCashless: String(data.cashless),
        }))
      } catch (error) {
        console.error('Не удалось загрузить дэш из SmartShell:', error)
      }
    }

    loadDash()
    const refreshTimer = window.setInterval(loadDash, 15_000)

    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [isLoggedIn])
  const workerOptions = workers
    .map((worker) => [worker.first_name, worker.last_name].filter(Boolean).join(' ').trim())
    .filter(Boolean)
  const productOptions = goodsCatalog
    .map((good) => good.title.trim())
    .filter((title, index, list) => title.length > 0 && list.indexOf(title) === index)
  const normalizedHistorySearch = historySearch.trim().toLocaleLowerCase('ru-RU')
  const filteredHistoryReports = reports.filter((report) => {
    const matchesFilter = historyFilter === 'all' || report.difference !== 0
    const matchesSearch = !normalizedHistorySearch || (report.workerName || 'Без имени').toLocaleLowerCase('ru-RU').includes(normalizedHistorySearch)
    return matchesFilter && matchesSearch
  })
  const historyPageCount = Math.max(1, Math.ceil(filteredHistoryReports.length / historyPageSize))
  const visibleHistoryReports = filteredHistoryReports.slice((historyPage - 1) * historyPageSize, historyPage * historyPageSize)
  const inventoryRows = goods.length ? goods : [
    { name: 'Adrenaline', quantity: 20 }, { name: 'Burn', quantity: 39 }, { name: 'Coca Cola', quantity: 26 }, { name: 'Flash', quantity: 166 },
  ]
  const inventoryDifferences = inventoryRows.map((good) => {
    const system = Number(good.quantity) || 0
    const fact = Number(inventoryFacts[String(good.id || good.name)] ?? system) || 0
    return { name: good.name, difference: fact - system }
  }).filter((item) => item.difference !== 0)
  const reportMetrics = useMemo(() => {
    const revenue = reports.reduce((sum, report) => sum + report.factTotal, 0)
    const difference = reports.reduce((sum, report) => sum + report.difference, 0)
    const cash = reports.reduce((sum, report) => sum + report.factCash, 0)
    const cashless = reports.reduce((sum, report) => sum + report.factCashless, 0)
    return {
      revenue,
      average: reports.length ? revenue / reports.length : 0,
      difference,
      cashPercent: revenue ? Math.round((cash / revenue) * 1000) / 10 : 0,
      cashlessPercent: revenue ? Math.round((cashless / revenue) * 1000) / 10 : 0,
    }
  }, [reports])
  const updateShift = (key: keyof typeof shiftForm, value: string) => setShiftForm((current) => ({ ...current, [key]: value }))
  const liveCustomValues = { ...customValues }
  categories.forEach((category) => {
    const fields = category.fields?.length
      ? category.fields
      : getCustomShiftFields({ id: String(category.id), label: category.title, tools: category.tools })
    const repeatedEmployee = fields.some((field) => field.type === 'employee' && field.multiple)
    if (repeatedEmployee) {
      const groups = goodsTakenGroups[String(category.id)] || []
      fields.filter((field) => field.type === 'input').forEach((field) => {
        liveCustomValues[field.id] = groups.map((group) => group.values[field.id]).filter(Boolean).join('\n')
      })
    }
  })
  const configuredCustomTotal = getCustomShiftTotal(categories.map((category) => ({ id: String(category.id), label: category.title, tools: category.tools, fields: category.fields })), liveCustomValues)
  const previewCalculation = calculateShift({ dashCash: shiftForm.dashCash, dashCashless: shiftForm.dashCashless, factCash: shiftForm.factCash, factCashless: shiftForm.factCashless, transfers: shiftForm.transfers, expenses: [] }, 0, 0, configuredCustomTotal)
  const headings: Record<string, [string, string, string]> = {
    'Сдать смену': ['', 'Формирование отчёта', ''],
    Отчёты: ['', 'Аналитика отчётов', 'Сводные показатели бизнеса за выбранный период.'],
    История: ['', 'История смен', ''],
    Зарплата: ['', 'Расчёт зарплаты', ''],
    Товары: ['', 'Инвентаризация товаров', ''],
    Сотрудники: ['', 'Сотрудники', ''],
    Настройки: ['', 'Общие настройки', ''],
  }
  const [eyebrow, title, subtitle] = headings[active] ?? ['РАЗДЕЛ', active, 'Рабочий раздел системы.']

  function toggleTool(tool: CategoryTool) {
    setSelectedTools((current) =>
      current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool],
    )
  }

  useEffect(() => {
    setGoodsTakenGroups((current) => {
      const next = { ...current }
      categories.forEach((category) => {
        const fields = category.fields?.length
          ? category.fields
          : getCustomShiftFields({ id: String(category.id), label: category.title, tools: category.tools })
        const employeeField = fields.find((field) => field.type === 'employee')
        const hasEmployee = Boolean(employeeField)
        const hasProduct = fields.some((field) => field.type === 'product')
        if ((hasEmployee && hasProduct) || employeeField?.multiple) {
          if (!next[String(category.id)]) {
            next[String(category.id)] = [{ id: `${category.id}-group-1`, workerName: '', products: [], quantities: {}, values: {} }]
          }
        }
      })
      return next
    })
  }, [categories])

  useEffect(() => {
    if (window.matchMedia('(min-width: 761px)').matches) {
      setExpandedCategories(new Set(categories.filter((category) => !category.hiddenByDefault).map((category) => category.id)))
    }
  }, [categories])

  function updateGoodsGroup(categoryId: number, groupId: string, update: (group: GoodsTakenGroup) => GoodsTakenGroup) {
    const key = String(categoryId)
    setGoodsTakenGroups((current) => ({
      ...current,
      [key]: (current[key] || []).map((group) => group.id === groupId ? update(group) : group),
    }))
  }

  function addGoodsGroup(categoryId: number) {
    const key = String(categoryId)
    setGoodsTakenGroups((current) => ({
      ...current,
      [key]: [...(current[key] || []), { id: `${categoryId}-group-${Date.now()}`, workerName: '', products: [], quantities: {}, values: {} }],
    }))
  }

  function removeGoodsGroup(categoryId: number, groupId: string) {
    const key = String(categoryId)
    setGoodsTakenGroups((current) => ({
      ...current,
      [key]: (current[key] || []).filter((group) => group.id !== groupId),
    }))
  }

  function beginCategoryEdit(category: ShiftCategory) {
    const fields = category.fields?.length ? category.fields : getCustomShiftFields({ id: String(category.id), label: category.title, tools: category.tools })
    const tools = Array.from(new Set(fields.map((field) => field.type))) as CategoryTool[]
    const labels = fields.filter((field) => field.type === 'input').map((field) => field.label)
    const inputFields = fields.filter((field) => field.type === 'input')
    const employeeField = fields.find((field) => field.type === 'employee')
    setEditingCategoryId(category.id)
    setCategoryEditorOpen(true)
    setCategoryName(category.title)
    setSelectedTools(tools.length ? tools : ['input'])
    setInputLabels(labels.length ? labels : [''])
    setInputTypes(inputFields.length ? inputFields.map((field) => field.valueType || 'text') : ['text'])
    setInputTotals(inputFields.length ? inputFields.map((field) => Boolean(field.includeInTotal)) : [false])
    setEmployeeMultiple(Boolean(employeeField?.multiple))
    onNotice(`Категория «${category.title}» открыта для настройки`)
  }

  function resetCategoryBuilder() {
    setEditingCategoryId(null)
    setCategoryName('')
    setSelectedTools(['input'])
    setInputLabels([''])
    setInputTypes(['text'])
    setInputTotals([false])
    setEmployeeMultiple(false)
  }

  function openNewCategoryEditor() {
    resetCategoryBuilder()
    setCategoryEditorOpen(true)
  }

  function closeCategoryEditor() {
    resetCategoryBuilder()
    setCategoryEditorOpen(false)
  }

  function moveCategory(categoryId: number, direction: -1 | 1) {
    const index = categories.findIndex((category) => category.id === categoryId)
    const target = index + direction
    if (index < 0 || target < 0 || target >= categories.length) return
    const next = [...categories]
    ;[next[index], next[target]] = [next[target], next[index]]
    onReorderCategories(next)
  }

  function createCategory() {
    const title = categoryName.trim()
    if (!title || selectedTools.length === 0) {
      onNotice('Укажите название и выберите хотя бы один инструмент')
      return
    }
    if (selectedTools.includes('input') && !inputLabels.some((label) => label.trim())) {
      onNotice('Укажите название поля для ввода')
      return
    }

    const fields: CustomShiftField[] = []
    if (selectedTools.includes('employee')) {
      fields.push({ id: `${Date.now()}-employee`, type: 'employee', label: 'Сотрудник', multiple: employeeMultiple })
    }
    if (selectedTools.includes('product')) {
      fields.push({
        id: `${Date.now()}-product`,
        type: 'product',
        label: 'Товар',
        multiple: true,
        defaultQuantity: 1,
      })
    }
    if (selectedTools.includes('input')) {
      inputLabels.filter((label) => label.trim()).forEach((label, index) => {
        fields.push({ id: `${Date.now()}-input-${index}`, type: 'input', label: label.trim(), valueType: inputTypes[index] || 'text', includeInTotal: inputTypes[index] === 'number' && Boolean(inputTotals[index]) })
      })
    }

    const wasEditing = editingCategoryId !== null
    onAddCategory(title, selectedTools, fields, editingCategoryId ?? undefined)
    resetCategoryBuilder()
    setCategoryEditorOpen(false)
    onNotice(`Категория «${title}» ${wasEditing ? 'обновлена' : 'добавлена'}`)
  }

  async function submitShift() {
    if (!shiftForm.workerName) {
      onNotice('Выберите сотрудника')
      return
    }
    const form = {
      dashCash: shiftForm.dashCash,
      dashCashless: shiftForm.dashCashless,
      factCash: shiftForm.factCash,
      factCashless: shiftForm.factCashless,
      transfers: shiftForm.transfers,
      expenses: [],
    }
    const configuredGoods = categories.flatMap((category) => {
      const fields = category.fields?.length
        ? category.fields
        : getCustomShiftFields({ id: String(category.id), label: category.title, tools: category.tools })
      const employee = fields.find((field) => field.type === 'employee')
      const productField = fields.find((field) => field.type === 'product')
      const groups = goodsTakenGroups[String(category.id)] || []
      if (employee && productField && groups.length) {
        return groups.flatMap((group) => group.products.map((title) => ({
          workerName: group.workerName || shiftForm.workerName,
          name: title,
          quantity: Math.max(1, Number(group.quantities[title]) || productField.defaultQuantity || 1),
          price: goodsCatalog.find((product) => product.title === title)?.cost || 0,
        })))
      }
      const selectedProducts = productField ? customProductSelections[productField.id] || [] : []
      return selectedProducts.map((title) => ({
        workerName: employee ? customValues[employee.id] || shiftForm.workerName : shiftForm.workerName,
        name: title,
        quantity: Math.max(1, Number(customQuantities[`${productField?.id}:${title}`]) || productField?.defaultQuantity || 1),
        price: goodsCatalog.find((product) => product.title === title)?.cost || 0,
      }))
    })
    const savedCustomValues = { ...customValues }
    const displayCustomValues: Record<string, string> = {}
    const cashTakenItems: { workerName: string; amount: number }[] = []
    categories.forEach((category) => {
      const fields = category.fields?.length
        ? category.fields
        : getCustomShiftFields({ id: String(category.id), label: category.title, tools: category.tools })
      const repeatedEmployee = fields.find((field) => field.type === 'employee' && field.multiple)
      const employeeField = fields.find((field) => field.type === 'employee')
      const productField = fields.find((field) => field.type === 'product')
      const amountFields = fields.filter((field) => field.type === 'input' && field.valueType === 'number')
      const groups = goodsTakenGroups[String(category.id)] || []
      if (repeatedEmployee) savedCustomValues[repeatedEmployee.id] = groups.map((group) => group.workerName).filter(Boolean).join(', ')
      fields.filter((field) => field.type === 'input' && repeatedEmployee).forEach((field) => {
        savedCustomValues[field.id] = groups.map((group) => group.values[field.id]).filter(Boolean).join('\n')
      })
      fields.forEach((field) => {
        const value = field.type === 'employee' && employeeField && groups.length
          ? groups.map((group) => group.workerName).filter(Boolean).join(', ')
          : field.type === 'product' && productField && groups.length
            ? groups.map((group) => group.products.map((title) => `${title} ×${group.quantities[title] || productField.defaultQuantity || 1}`).join(', ')).filter(Boolean).join('\n')
          : field.type === 'input' && repeatedEmployee
            ? groups.map((group) => group.values[field.id]).filter(Boolean).join('\n')
            : field.type === 'product'
              ? (customProductSelections[field.id] || []).join(', ')
              : customValues[field.id] || ''
        if (value.trim()) displayCustomValues[`${category.title}: ${field.label}`] = value
      })

      if (employeeField && !productField && amountFields.length) {
        amountFields.forEach((field) => {
          const label = `${category.title}: ${field.label}`
          if (groups.length) {
            groups.forEach((group) => {
              const amount = Number(String(group.values[field.id] || '').replace(',', '.')) || 0
              if (group.workerName && amount > 0) cashTakenItems.push({ workerName: group.workerName, amount })
            })
          } else {
            const amount = Number(String(customValues[field.id] || '').replace(',', '.')) || 0
            const workerName = customValues[employeeField.id] || shiftForm.workerName
            if (workerName && amount > 0) cashTakenItems.push({ workerName, amount })
          }
          delete displayCustomValues[label]
        })
      }
    })
    const calculation = calculateShift(form, 0, 0, getCustomShiftTotal(categories.map((category) => ({ id: String(category.id), label: category.title, tools: category.tools, fields: category.fields })), savedCustomValues))
    const report: SavedReport = {
      id: String(Date.now()),
      date: new Date().toISOString(),
      workerName: shiftForm.workerName,
      dashTotal: calculation.dashTotal,
      dashCash: Number(shiftForm.dashCash) || 0,
      dashCashless: Number(shiftForm.dashCashless) || 0,
      factTotal: calculation.factTotal,
      factCash: Number(shiftForm.factCash) || 0,
      factCashless: Number(shiftForm.factCashless) || 0,
      transfers: Number(shiftForm.transfers) || 0,
      expenses: [],
      goodsTaken: configuredGoods,
      cashTakenItems,
      customValues: displayCustomValues,
      twoPercent: calculation.twoPercent,
      difference: calculation.difference,
    }
    await saveReport(report)
    window.localStorage.removeItem('shift-report-draft')
    const copied = await copyReportText(getReportText(report))
    onShiftSaved(report)
    onNotice(copied ? 'Отчёт сохранён и скопирован' : 'Отчёт сохранён, но не удалось скопировать текст')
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
              <div className="section-content">
                <div className="section-title"><h2>Основные данные</h2></div>
                <div className="fields two-columns">
                  <label className="field">
                    <span>Сотрудник</span>
                    <select value={shiftForm.workerName} onChange={(event) => updateShift('workerName', event.target.value)} disabled={Boolean(currentUserName)}>
                      <option value="">Выберите сотрудника</option>
                      {currentUserName && !workerOptions.includes(currentUserName) && <option value={currentUserName}>{currentUserName}</option>}
                      {workerOptions.map((worker) => (
                        <option key={worker}>{worker}</option>
                      ))}
                    </select>
                  </label>
                  <Field label="Дата смены" type="date" value={shiftForm.shiftDate} onChange={(value) => updateShift('shiftDate', value)} />
                </div>
              </div>
            </article>
            <article className="panel form-section">
              <div className="section-content">
                <div className="section-title"><h2>Дэш / терминал</h2><span className="connected"><i /> SMARTSHELL</span></div>
                <div className="fields three-columns">
                  <Field label="Наличные" value={shiftForm.dashCash} placeholder="0" onChange={(value) => updateShift('dashCash', value)} />
                  <Field label="Карта" value={shiftForm.dashCashless} placeholder="0" onChange={(value) => updateShift('dashCashless', value)} />
                  <div className="field-total"><span>ИТОГО</span><strong>{(Number(shiftForm.dashCash) + Number(shiftForm.dashCashless)).toLocaleString('ru-RU')} ₽</strong></div>
                </div>
              </div>
            </article>
            <article className="panel form-section">
              <div className="section-content">
                <div className="section-title"><h2>Фактическая касса</h2></div>
                <div className="fields three-columns">
                  <Field label="Наличные" value={shiftForm.factCash} placeholder="0" onChange={(value) => updateShift('factCash', value)} />
                  <Field label="Карта" value={shiftForm.factCashless} placeholder="0" onChange={(value) => updateShift('factCashless', value)} />
                  <Field label="Переводы" value={shiftForm.transfers} placeholder="0" onChange={(value) => updateShift('transfers', value)} />
                </div>
                <div className="field-total actual-total"><span>ИТОГО</span><strong>{previewCalculation.factTotal.toLocaleString('ru-RU')} ₽</strong></div>
              </div>
            </article>
            {categories.map((category) => {
              const fields = category.fields?.length
                ? category.fields
                : getCustomShiftFields({ id: String(category.id), label: category.title, tools: category.tools })
              const employeeField = fields.find((field) => field.type === 'employee')
              const productField = fields.find((field) => field.type === 'product')
              const hasGoodsAssignment = Boolean(employeeField && productField)
              const allowsMultipleEmployees = employeeField?.multiple === true
              const hasRepeatedAssignment = Boolean(employeeField && allowsMultipleEmployees)
              const groups = goodsTakenGroups[String(category.id)] || []

              return (
                <article className={`panel form-section custom-form-section ${expandedCategories.has(category.id) ? 'is-expanded' : 'is-collapsed'}`} key={category.id}>
                  <div className="section-content">
                    <div className="section-title">
                      <button type="button" className="category-toggle" onClick={() => setExpandedCategories((current) => {
                        const next = new Set(current)
                        if (next.has(category.id)) next.delete(category.id)
                        else next.add(category.id)
                        return next
                      })} aria-expanded={expandedCategories.has(category.id)}>
                        <h2>{category.title}</h2><span>{expandedCategories.has(category.id) ? 'СВЕРНУТЬ' : 'ОТКРЫТЬ'}</span>
                      </button>
                    </div>
                    {expandedCategories.has(category.id) && <div className="custom-fields">
                      {hasGoodsAssignment && employeeField && productField && (
                        <div className="goods-assignment">
                          <div className="assignment-intro">
                            <strong>{allowsMultipleEmployees ? 'Данные сотрудников' : 'Товары сотрудников'}</strong>
                            <span>{allowsMultipleEmployees ? 'Для каждого сотрудника заполните все поля категории отдельно.' : 'Укажите сотрудника и товары, взятые под зарплату.'}</span>
                          </div>
                          {groups.map((group, groupIndex) => {
                            const dropdownId = `${category.id}:${group.id}`
                            return (
                              <div className="goods-assignment-row" key={group.id}>
                                <div className="assignment-row-head">
                                  <strong>Сотрудник {groupIndex + 1}</strong>
                                  {allowsMultipleEmployees && groups.length > 1 && (
                                    <button type="button" className="remove-assignment" onClick={() => removeGoodsGroup(category.id, group.id)}>
                                      Удалить
                                    </button>
                                  )}
                                </div>
                                <label className="field">
                                  <span>{employeeField.label}</span>
                                  <select value={group.workerName} onChange={(event) => updateGoodsGroup(category.id, group.id, (current) => ({ ...current, workerName: event.target.value }))}>
                                    <option value="">Выберите сотрудника</option>
                                    {workerOptions.map((worker) => <option key={worker}>{worker}</option>)}
                                  </select>
                                </label>
                                <div className="field product-dropdown-field">
                                  <span>{productField.label}</span>
                                  <button type="button" className="product-dropdown-trigger" disabled={!productOptions.length} onClick={() => setOpenProductDropdown((current) => current === dropdownId ? null : dropdownId)}>
                                    {group.products.length ? `Выбрано: ${group.products.length}` : 'Выберите товары'}
                                    <span>⌄</span>
                                  </button>
                                  {openProductDropdown === dropdownId && (
                                    <div className="product-dropdown-menu">
                                      {goodsCatalog.length ? goodsCatalog.map((product) => {
                                        const selected = group.products.includes(product.title)
                                        return (
                                          <label className="product-dropdown-option" key={product.id}>
                                            <input
                                              type="checkbox"
                                              checked={selected}
                                              onChange={() => updateGoodsGroup(category.id, group.id, (current) => {
                                                if (selected) {
                                                  const quantities = { ...current.quantities }
                                                  delete quantities[product.title]
                                                  return { ...current, products: current.products.filter((title) => title !== product.title), quantities }
                                                }
                                                return {
                                                  ...current,
                                                  products: [...current.products, product.title],
                                                  quantities: { ...current.quantities, [product.title]: String(productField.defaultQuantity || 1) },
                                                }
                                              })}
                                            />
                                            <span>{product.title}</span>
                                          </label>
                                        )
                                      }) : <span className="builder-empty">Нет товаров из SmartShell</span>}
                                    </div>
                                  )}
                                  <small className="field-hint">Можно выбрать несколько товаров</small>
                                  <div className="custom-quantity-list">
                                    {group.products.map((title) => (
                                      <label className="custom-quantity-row" key={title}>
                                        <span>{title}</span>
                                        <input
                                          type="number"
                                          min="1"
                                          value={group.quantities[title] ?? String(productField.defaultQuantity || 1)}
                                          onFocus={(event) => event.currentTarget.select()}
                                          onChange={(event) => updateGoodsGroup(category.id, group.id, (current) => ({ ...current, quantities: { ...current.quantities, [title]: event.target.value } }))}
                                          aria-label={`Количество: ${title}`}
                                        />
                                      </label>
                                    ))}
                                  </div>
                                </div>
                                {allowsMultipleEmployees && fields.filter((field) => field.type === 'input').map((field) => (
                                  <div className="custom-field" key={field.id}>
                                    <Field
                                      label={field.label}
                                      placeholder="Введите значение"
                                      value={group.values[field.id] || ''}
                                      onChange={(value) => updateGoodsGroup(category.id, group.id, (current) => ({ ...current, values: { ...current.values, [field.id]: value } }))}
                                    />
                                  </div>
                                ))}
                              </div>
                            )
                          })}
                          {allowsMultipleEmployees && <button type="button" className="add-assignment" onClick={() => addGoodsGroup(category.id)}>+ Добавить сотрудника</button>}
                        </div>
                      )}

                      {allowsMultipleEmployees && employeeField && !productField && (
                        <div className="goods-assignment">
                          <div className="assignment-intro">
                            <strong>Данные сотрудников</strong>
                            <span>Для каждого сотрудника заполните все поля категории отдельно.</span>
                          </div>
                          {groups.map((group, groupIndex) => (
                            <div className="goods-assignment-row" key={group.id}>
                              <div className="assignment-row-head">
                                <strong>Сотрудник {groupIndex + 1}</strong>
                                {groups.length > 1 && <button type="button" className="remove-assignment" onClick={() => removeGoodsGroup(category.id, group.id)}>Удалить</button>}
                              </div>
                              <label className="field">
                                <span>{employeeField.label}</span>
                                <select value={group.workerName} onChange={(event) => updateGoodsGroup(category.id, group.id, (current) => ({ ...current, workerName: event.target.value }))}>
                                  <option value="">Выберите сотрудника</option>
                                  {workerOptions.map((worker) => <option key={worker}>{worker}</option>)}
                                </select>
                              </label>
                              {fields.filter((field) => field.type === 'input').map((field) => (
                                <div className="custom-field" key={field.id}>
                                  <Field
                                    label={field.label}
                                    placeholder="Введите значение"
                                    value={group.values[field.id] || ''}
                                    onChange={(value) => updateGoodsGroup(category.id, group.id, (current) => ({ ...current, values: { ...current.values, [field.id]: value } }))}
                                  />
                                </div>
                              ))}
                            </div>
                          ))}
                          <button type="button" className="add-assignment" onClick={() => addGoodsGroup(category.id)}>+ Добавить сотрудника</button>
                        </div>
                      )}

                      {fields.filter((field) => !(hasRepeatedAssignment || (hasGoodsAssignment && (field.type === 'employee' || field.type === 'product')))).map((field) => (
                        <div className="custom-field" key={field.id}>
                          {field.type === 'product' && (
                            <div className="field product-dropdown-field">
                              <span>{field.label}</span>
                              <button type="button" className="product-dropdown-trigger" disabled={!productOptions.length} onClick={() => setOpenProductDropdown((current) => current === field.id ? null : field.id)}>
                                {customProductSelections[field.id]?.length ? `Выбрано: ${customProductSelections[field.id].length}` : (customValues[field.id] || 'Выберите товар')}
                                <span>⌄</span>
                              </button>
                              {openProductDropdown === field.id && (
                                <div className="product-dropdown-menu">
                                  {goodsCatalog.length ? goodsCatalog.map((product) => {
                                    const selected = (customProductSelections[field.id] || []).includes(product.title)
                                    return (
                                      <label className="product-dropdown-option" key={product.id}>
                                        <input type="checkbox" checked={selected} onChange={() => setCustomProductSelections((current) => ({
                                          ...current,
                                          [field.id]: selected ? (current[field.id] || []).filter((title) => title !== product.title) : [...(current[field.id] || []), product.title],
                                        }))} />
                                        <span>{product.title}</span>
                                      </label>
                                    )
                                  }) : <span className="builder-empty">Нет товаров из SmartShell</span>}
                                </div>
                              )}
                              {field.multiple && <small className="field-hint">Можно выбрать несколько товаров</small>}
                              {field.multiple && (
                                <div className="custom-quantity-list">
                                  {goodsCatalog.map((product) => {
                                    const selected = (customProductSelections[field.id] || []).includes(product.title)
                                    return selected ? (
                                      <label className="custom-quantity-row" key={product.id}>
                                        <span>{product.title}</span>
                                        <input type="number" min="1" value={customQuantities[`${field.id}:${product.title}`] ?? String(field.defaultQuantity || 1)} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setCustomQuantities((current) => ({ ...current, [`${field.id}:${product.title}`]: event.target.value }))} aria-label={`Количество: ${product.title}`} />
                                      </label>
                                    ) : null
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                          {field.type === 'employee' && !field.multiple && (
                            <label className="field">
                              <span>{field.label}</span>
                              <select value={customValues[field.id] || ''} onChange={(event) => setCustomValues((current) => ({ ...current, [field.id]: event.target.value }))}>
                                <option value="" disabled>Выберите сотрудника</option>
                                {workerOptions.map((worker) => <option key={worker}>{worker}</option>)}
                              </select>
                            </label>
                          )}
                          {field.type === 'input' && <Field label={field.label} placeholder="Введите значение" value={customValues[field.id] || ''} onChange={(value) => setCustomValues((current) => ({ ...current, [field.id]: value }))} />}
                        </div>
                      ))}
                    </div>}
                  </div>
                </article>
              )
            })}
          </div>
          <aside className="panel summary-panel">
            <p className="eyebrow">ИТОГ СМЕНЫ</p>
            <h2>Предварительный расчёт</h2>
            {(() => {
              const differenceLabel = previewCalculation.difference > 0 ? 'Пересдача' : previewCalculation.difference < 0 ? 'Недостача' : 'Ровно'
              return (
            <div className="summary-lines">
              <div><span>Выручка</span><strong>{previewCalculation.factTotal.toLocaleString('ru-RU')} ₽</strong></div>
              <div><span>{previewCalculation.factTotal > 10000 ? '3%' : '2%'} от факта</span><strong>{previewCalculation.twoPercent.toLocaleString('ru-RU')} ₽</strong></div>
              <div className={previewCalculation.difference < 0 ? 'danger' : 'positive'}><span>{differenceLabel}</span><strong>{previewCalculation.difference > 0 ? '+' : ''}{previewCalculation.difference.toLocaleString('ru-RU')} ₽</strong></div>
            </div>
              )
            })()}
            <div className={`summary-total ${previewCalculation.difference < 0 ? 'is-danger' : 'is-positive'}`}><span>К сдаче</span><strong>{`${previewCalculation.difference > 0 ? '+' : ''}${previewCalculation.difference.toLocaleString('ru-RU')} ₽`}</strong></div>
            <button className="wide-action" onClick={submitShift}>Отправить отчёт</button>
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
              ['ВЫРУЧКА', `${reportMetrics.revenue.toLocaleString('ru-RU')} ₽`, `${reports.length} смен`, true],
              ['СРЕДНИЙ ЧЕК', `${Math.round(reportMetrics.average).toLocaleString('ru-RU')} ₽`, 'по закрытым сменам', true],
              ['СМЕН ЗАКРЫТО', String(reports.length), 'в истории', false],
              ['РАСХОЖДЕНИЯ', `${reportMetrics.difference.toLocaleString('ru-RU')} ₽`, `${reportMetrics.revenue ? Math.abs(reportMetrics.difference / reportMetrics.revenue * 100).toFixed(2) : '0'}% выручки`, false],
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
                {(reports.length ? reports.slice(0, 12).map((report) => report.factTotal) : [0]).map((amount, index, values) => {
                  const max = Math.max(...values, 1)
                  const height = Math.max(8, (amount / max) * 100)
                  return <i key={index} style={{ height: `${height}%` }}><span>{index % 3 === 0 ? `${index + 1}.11` : ''}</span></i>
                })}
              </div>
            </article>
            <article className="panel">
              <div className="panel-header"><div><p className="eyebrow">СТРУКТУРА</p><h2>Тип оплаты</h2></div></div>
              <div className="payment-donut"><div><strong>{reportMetrics.revenue.toLocaleString('ru-RU')} ₽</strong><span>ВСЕГО</span></div></div>
              <div className="payment-legend"><div><i /><span>Наличные</span><strong>{reportMetrics.cashPercent}%</strong></div><div><i /><span>Безналичные</span><strong>{reportMetrics.cashlessPercent}%</strong></div></div>
            </article>
          </div>
        </>
      )}

      {active === 'История' && (
        <article className="panel data-panel">
          <div className="table-tools">
            <div className="search-box">⌕ <input aria-label="Поиск" placeholder="Поиск по сотруднику" value={historySearch} onChange={(event) => { setHistorySearch(event.target.value); setHistoryPage(1) }} /></div>
            <div className="segmented">
              <button className={historyFilter === 'all' ? 'active' : ''} onClick={() => { setHistoryFilter('all'); setHistoryPage(1) }}>Все</button>
              <button className={historyFilter === 'differences' ? 'active' : ''} onClick={() => { setHistoryFilter('differences'); setHistoryPage(1) }}>С расхождением</button>
            </div>
          </div>
          <div className="data-table history-table">
            <div className="table-row table-head"><span>ДАТА / ВРЕМЯ</span><span>СОТРУДНИК</span><span>ВЫРУЧКА</span><span>РАСХОЖДЕНИЕ</span><span>СТАТУС</span><span /></div>
            {visibleHistoryReports.map((report) => {
              const difference = report.difference === 0 ? 'Точно' : `${report.difference > 0 ? '+' : '−'} ${Math.abs(report.difference).toLocaleString('ru-RU')} ₽`
              const row = [new Date(report.date).toLocaleString('ru-RU'), report.workerName || 'Без имени', `${report.factTotal.toLocaleString('ru-RU')} ₽`, difference, 'Закрыта']
              return (
              <button className="table-row" key={report.id} onClick={() => setSelectedReport(report)}>
                {row.map((cell, index) => <span key={cell} className={index === 3 ? (cell.startsWith('−') ? 'negative' : 'positive') : ''}>{cell}</span>)}
                <span>→</span>
              </button>
              )
            })}
          </div>
          <div className="pagination">
            <span>Показано {filteredHistoryReports.length ? (historyPage - 1) * historyPageSize + 1 : 0}–{Math.min(historyPage * historyPageSize, filteredHistoryReports.length)} из {filteredHistoryReports.length} смен</span>
            <div>
              <button disabled={historyPage === 1} onClick={() => setHistoryPage((page) => Math.max(1, page - 1))}>←</button>
              {getPaginationItems(historyPage, historyPageCount).map((item) => typeof item === 'number' ? (
                <button key={item} className={historyPage === item ? 'active' : ''} onClick={() => setHistoryPage(item)}>{item}</button>
              ) : (
                <span key={item} aria-hidden="true">…</span>
              ))}
              <button disabled={historyPage === historyPageCount} onClick={() => setHistoryPage((page) => Math.min(historyPageCount, page + 1))}>→</button>
            </div>
          </div>
        </article>
      )}

      {selectedReport && (
        <div
          role="presentation"
          onClick={() => setSelectedReport(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 20, display: 'grid', placeItems: 'center', padding: 24, background: 'rgba(8, 12, 18, 0.72)' }}
        >
          <article className="panel" role="dialog" aria-modal="true" aria-labelledby="report-view-title" onClick={(event) => event.stopPropagation()} style={{ width: 'min(720px, 100%)', maxHeight: '90vh', overflow: 'auto' }}>
            <div className="panel-header">
              <div>
                <p className="eyebrow">ПРОСМОТР ОТЧЁТА</p>
                <h2 id="report-view-title">{selectedReport.workerName || 'Без имени'}</h2>
                <p>{new Date(selectedReport.date).toLocaleString('ru-RU')}</p>
              </div>
              <button aria-label="Закрыть просмотр" onClick={() => setSelectedReport(null)}>Закрыть</button>
            </div>
            <div className="summary-lines">
              <div><span>Дэш</span><strong>{selectedReport.dashTotal.toLocaleString('ru-RU')} ₽</strong></div>
              <div><span>Факт</span><strong>{selectedReport.factTotal.toLocaleString('ru-RU')} ₽</strong></div>
              <div><span>Нал / карта</span><strong>{selectedReport.factCash.toLocaleString('ru-RU')} / {selectedReport.factCashless.toLocaleString('ru-RU')} ₽</strong></div>
              <div><span>2%</span><strong>{selectedReport.twoPercent.toLocaleString('ru-RU')} ₽</strong></div>
              <div><span>Расхождение</span><strong>{selectedReport.difference.toLocaleString('ru-RU')} ₽</strong></div>
            </div>
            <pre style={{ whiteSpace: 'pre-wrap', margin: '24px 0 0', color: 'var(--text, #dce5ef)', font: 'inherit', lineHeight: 1.55 }}>{getReportText(selectedReport)}</pre>
            <button className="wide-action" style={{ marginTop: 20 }} onClick={() => copyReportText(getReportText(selectedReport)).then((copied) => onNotice(copied ? 'Текст отчёта скопирован' : 'Не удалось скопировать текст'))}>Копировать текст отчёта</button>
          </article>
        </div>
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
            <button className="wide-action compact" onClick={() => onNotice('Остатки обновлены')}>Обновить остатки</button>
          </div>
          <div className="inventory-head"><span>ТОВАР</span><span>В СИСТЕМЕ</span><span>ФАКТ</span><span>РАСХОЖДЕНИЕ</span></div>
          {inventoryRows.map((good) => {
            const system = Number(good.quantity) || 0
            const fact = Number(inventoryFacts[String(good.id || good.name)] ?? system) || 0
            const difference = fact - system
            return <div className="inventory-row" key={good.id || good.name}><strong>{good.name}</strong><span>{system} шт</span><input aria-label={`Фактический остаток ${good.name}`} value={inventoryFacts[String(good.id || good.name)] ?? String(system)} onChange={(event) => onInventoryFactChange(String(good.id || good.name), event.target.value)} /><span className={difference < 0 ? 'negative' : 'positive'}>{difference === 0 ? 'Точно' : `${difference} шт`}</span></div>
          })}
          <div className="inventory-differences">
            <div className="inventory-differences-head"><strong>Расхождения</strong></div>
            {inventoryDifferences.length > 0 && <div className="inventory-differences-list">{inventoryDifferences.map((item) => <span key={item.name} className={item.difference > 0 ? 'positive' : 'negative'}>{item.name} {item.difference > 0 ? '+' : ''}{item.difference}</span>)}</div>}
          </div>
          <div className="inventory-footer"><button onClick={() => { onInventorySave().then(() => onNotice('Инвентаризация сохранена')) }}>Сохранить проверку</button></div>
        </article>
      )}

      {active === 'Сотрудники' && (
        <>
          <div className="team-toolbar"><div><span>ВСЕГО В КОМАНДЕ</span><strong>{workers.length} сотрудников</strong></div><button onClick={() => onNotice('Форма нового сотрудника открыта')}>+ Добавить сотрудника</button></div>
          {workersLoadError && <p role="alert" className="builder-hint">Не удалось загрузить сотрудников из Supabase: {workersLoadError}</p>}
          <div className="staff-grid">
            {(workers.length ? workers.map((worker) => {
              const name = [worker.first_name, worker.last_name].filter(Boolean).join(' ') || worker.nickname || 'Без имени'
              const initials = name.split(/\s+/).map((part: string) => part[0]).join('').slice(0, 2).toUpperCase()
              return [initials, name, worker.role || worker.roles || 'Сотрудник', Number(worker.base_salary || 0).toLocaleString('ru-RU')]
            }) : []).map(([initials, name, role, rate], index) => (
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
                <div><h2>Категории формы</h2><p>Блоки появятся во вкладке «Сдать смену».</p></div>
              </div>
              <span className="category-count">{categories.length} КАТЕГОРИИ</span>
              <button type="button" className="open-category-editor" onClick={openNewCategoryEditor}>Редактировать категории</button>
            </div>
            <div className="category-list">
              {categories.map((category) => (
                <article className="category-card" key={category.id}>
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
                  <div className="category-actions">
                    <button type="button" className="move-category" onClick={() => moveCategory(category.id, -1)} aria-label={`Поднять категорию ${category.title}`}>↑</button>
                    <button type="button" className="move-category" onClick={() => moveCategory(category.id, 1)} aria-label={`Опустить категорию ${category.title}`}>↓</button>
                    <button
                      className="edit-category"
                      aria-label={`Настроить категорию ${category.title}`}
                      onClick={() => beginCategoryEdit(category)}
                    >
                      Настроить
                    </button>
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
                  </div>
                  <label className="category-visibility">
                    <input type="checkbox" checked={Boolean(category.hiddenByDefault)} onChange={(event) => onToggleCategoryHidden(category.id, event.target.checked)} />
                    <span>Скрывать по умолчанию в сдаче смены</span>
                  </label>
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

          {categoryEditorOpen && <div className="category-editor-overlay" role="dialog" aria-modal="true" aria-label="Редактор категорий">
          <aside className="panel category-builder category-editor-modal">
            <div className="category-editor-header"><p className="eyebrow">РЕДАКТОР КАТЕГОРИЙ</p><button type="button" className="category-editor-close" onClick={closeCategoryEditor}>Закрыть</button></div>
            <p className="eyebrow">{editingCategoryId ? 'НАСТРОЙКА КАТЕГОРИИ' : 'НОВАЯ КАТЕГОРИЯ'}</p>
            <h2>{editingCategoryId ? 'Измените блок формы' : 'Соберите блок формы'}</h2>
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
                <span><strong>Выбор товара</strong><small>Выпадающий список в сдаче смены</small></span>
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

            {selectedTools.includes('employee') && (
              <div className="builder-options employee-count-options">
                <span className="picker-label">КОЛИЧЕСТВО СОТРУДНИКОВ</span>
                <p className="builder-hint">Выберите, сколько сотрудников можно указать в этой категории при сдаче смены.</p>
                <div className="employee-mode-options">
                  <button type="button" className={!employeeMultiple ? 'selected' : ''} onClick={() => setEmployeeMultiple(false)}>
                    <strong>Один сотрудник</strong>
                    <small>Одна строка выбора</small>
                  </button>
                  <button type="button" className={employeeMultiple ? 'selected' : ''} onClick={() => setEmployeeMultiple(true)}>
                    <strong>Несколько сотрудников</strong>
                    <small>Можно добавлять строки</small>
                  </button>
                </div>
              </div>
            )}

            {selectedTools.includes('input') && (
              <div className="builder-options">
                <span className="picker-label">ПОЛЯ ДЛЯ ВВОДА</span>
                <p className="builder-hint">Добавьте одно или несколько полей и задайте каждому название.</p>
                {inputLabels.map((label, index) => (
                  <div className="input-config-row" key={index}>
                    <input
                      value={label}
                      onChange={(event) => setInputLabels((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                      placeholder={`Название поля ${index + 1}`}
                    />
                    <select value={inputTypes[index] || 'text'} onChange={(event) => setInputTypes((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value as 'text' | 'number' : item))} aria-label={`Тип поля ${index + 1}`}>
                      <option value="text">Текстовое</option>
                      <option value="number">Числовое</option>
                    </select>
                    {(inputTypes[index] || 'text') === 'number' && <label><input type="checkbox" checked={Boolean(inputTotals[index])} onChange={(event) => setInputTotals((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.checked : item))} /> В итог</label>}
                    {inputLabels.length > 1 && <button type="button" aria-label={`Удалить поле ${index + 1}`} onClick={() => { setInputLabels((current) => current.filter((_, itemIndex) => itemIndex !== index)); setInputTypes((current) => current.filter((_, itemIndex) => itemIndex !== index)); setInputTotals((current) => current.filter((_, itemIndex) => itemIndex !== index)) }}>×</button>}
                  </div>
                ))}
                <button type="button" className="add-field-action" onClick={() => { setInputLabels((current) => [...current, '']); setInputTypes((current) => [...current, 'text']); setInputTotals((current) => [...current, false]) }}>+ Добавить поле</button>
              </div>
            )}

            <div className="category-preview">
              <span>ПРЕДПРОСМОТР</span>
              <strong>{categoryName || 'Название категории'}</strong>
              <small>{selectedTools.length ? `${selectedTools.length} типа полей` : 'Инструменты не выбраны'}</small>
              <div className="category-preview-form"><span>Так увидит сотрудник</span><div className="preview-field">{categoryName || 'Название категории'}</div>{selectedTools.includes('employee') && <div className="preview-field">Выберите сотрудника</div>}{selectedTools.includes('product') && <div className="preview-field">Выберите товары</div>}{inputLabels.filter(Boolean).map((label) => <div className="preview-field" key={label}>{label}</div>)}</div>
            </div>

            <div className="builder-actions">
              <button className="wide-action" onClick={createCategory}>{editingCategoryId ? 'Сохранить изменения' : 'Добавить категорию'}</button>
              {editingCategoryId && <button type="button" className="cancel-category" onClick={closeCategoryEditor}>Отменить</button>}
            </div>
          </aside>
          </div>}
        </div>
      )}
    </>
  )
}

export default function DesignApp() {
  const { isLoggedIn, currentUserName, userRoles, logout } = useAuth()

  useEffect(() => {
    document.documentElement.classList.add('shift-report-web')
    document.body.classList.add('shift-report-web')
    return () => {
      document.documentElement.classList.remove('shift-report-web')
      document.body.classList.remove('shift-report-web')
    }
  }, [])
  const [reports, setReports] = useState<SavedReport[]>([])
  const [workers, setWorkers] = useState<any[]>([])
  const [goods, setGoods] = useState<any[]>([])
  const [goodsCatalog, setGoodsCatalog] = useState<ProductOption[]>([])
  const [workersLoadError, setWorkersLoadError] = useState('')
  const [inventoryFacts, setInventoryFacts] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!isLoggedIn) {
      setGoods([])
      setGoodsCatalog([])
      return
    }

    getHistory().then(setReports)
    getWorkersWithSettings().then((items) => {
      setWorkersLoadError('')
      setWorkers(items)
    }).catch((error: any) => {
      setWorkers([])
      setWorkersLoadError(error?.message || 'Не удалось загрузить сотрудников из Supabase')
    })
    Promise.all([getGoodsData(), getGoodsWithPrices().catch(() => [])]).then(([items, pricedItems]) => {
      setGoods(items)
      const prices = new Map(pricedItems.map((item) => [item.id, item.cost]))
      setGoodsCatalog(items.map((item) => ({ id: item.id, title: item.name, cost: prices.get(item.id) || 0 })))
    }).catch(() => {
      setGoods([])
      setGoodsCatalog([])
    })
    getLatestInventoryCheck().then((items) => {
      if (items) setInventoryFacts(Object.fromEntries(items.map((item) => [String(item.id || item.name), item.factQuantity])))
    })
    getCustomShiftItems().then((items) => {
      setCategories(items.map((item) => ({ id: Number(item.id) || Date.now(), title: item.label, tools: (item.tools || ['input']) as CategoryTool[], fields: item.fields, hiddenByDefault: item.hiddenByDefault })))
    })
  }, [isLoggedIn])

  const [active, setActive] = useState(() => {
    try {
      return window.localStorage.getItem('shift-report-active-page') || 'Обзор'
    } catch {
      return 'Обзор'
    }
  })
  const [period, setPeriod] = useState('7 дней')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [noticeVisible, setNoticeVisible] = useState(false)
  const [categories, setCategories] = useState<ShiftCategory[]>(initialCategories)
  const userDisplayName = currentUserName || 'Авторизованный пользователь'
  const userInitials = userDisplayName.split(/\s+/).filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '—'
  const userRole = userRoles[0] || 'Пользователь'

  useEffect(() => {
    try {
      window.localStorage.setItem('shift-report-active-page', active)
    } catch {
      // Локальное хранилище может быть недоступно в приватном режиме браузера.
    }
  }, [active])

  useEffect(() => {
    if (!notice) {
      setNoticeVisible(false)
      return
    }

    setNoticeVisible(true)
    const hideTimer = window.setTimeout(() => setNoticeVisible(false), 4000)
    const removeTimer = window.setTimeout(() => setNotice(''), 4300)
    return () => {
      window.clearTimeout(hideTimer)
      window.clearTimeout(removeTimer)
    }
  }, [notice])

  const dashboard = useMemo(() => {
    const cash = reports.reduce((sum, report) => sum + report.factCash, 0)
    const cashless = reports.reduce((sum, report) => sum + report.factCashless, 0)
    const cleaner = reports.reduce((sum, report) => sum + (report.cleanerAmount || 0), 0)
    const productsMap = new Map<string, { quantity: number; total: number }>()
    reports.forEach((report) => report.goodsTaken?.forEach((good) => {
      const current = productsMap.get(good.name) || { quantity: 0, total: 0 }
      productsMap.set(good.name, { quantity: current.quantity + good.quantity, total: current.total + good.quantity * good.price })
    }))
    return {
      cash,
      cashless,
      cleaner,
      revenue: cash + cashless + cleaner,
      products: Array.from(productsMap.entries()).sort(([, a], [, b]) => b.quantity - a.quantity).slice(0, 5),
      shifts: reports.slice(0, 5),
    }
  }, [reports])

  const saveInventory = async () => {
    await saveInventoryCheck(goods.map((good) => ({
      id: String(good.id || good.name),
      name: good.name,
      shellQuantity: Number(good.quantity) || 0,
      factQuantity: inventoryFacts[String(good.id || good.name)] ?? String(good.quantity || 0),
    })))
  }

  function chooseSection(label: string) {
    setActive(label)
    setMenuOpen(false)
    if (label !== 'Обзор') setNotice(`Раздел «${label}» выбран`)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="brand">
          <div>
            <strong>CyberStreet</strong>
            <span>СЕРВИС СДАЧИ СМЕН</span>
          </div>
        </div>

        <nav className="nav" aria-label="Основная навигация">
          <span className="nav-caption">НАВИГАЦИЯ</span>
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
            <div className="avatar">{userInitials}</div>
            <div>
              <strong>{userDisplayName}</strong>
              <span>{userRole}</span>
            </div>
            <button aria-label="Выйти" onClick={() => logout()}>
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
          <div className="mobile-brand">CyberStreet</div>
          <button className="primary-action" onClick={() => chooseSection('Сдать смену')}>
            <Icon name="plus" size={18} />
            Закрытие смены
          </button>
        </header>

        <div className="content">
          {active === 'Обзор' ? (
          <>
          <section className="page-heading">
            <div>
              <p className="eyebrow"></p>
              <h1>{active === 'Обзор' ? 'Общая статистика' : active}</h1>
              <p></p>
            </div>
            <div className="date">ПН, 24 НОЯБРЯ</div>
          </section>

          <section className="stats-grid" aria-label="Ключевые показатели">
            <article className="stat-card main-stat">
              <div className="stat-top"><span>ОБЩАЯ ВЫРУЧКА</span></div>
              <strong>{dashboard.revenue.toLocaleString('ru-RU')} <em>₽</em></strong>
              <div className="change"><Icon name="trend" size={15} /> {reports.length} закрытых смен</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>НАЛИЧНЫЕ</span></div>
              <strong>{dashboard.cash.toLocaleString('ru-RU')} <em>₽</em></strong>
              <p>{dashboard.revenue ? Math.round((dashboard.cash / dashboard.revenue) * 100) : 0}% от выручки</p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>БЕЗНАЛИЧНЫЕ</span></div>
              <strong>{dashboard.cashless.toLocaleString('ru-RU')} <em>₽</em></strong>
              <p>{dashboard.revenue ? Math.round((dashboard.cashless / dashboard.revenue) * 100) : 0}% от выручки</p>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span>УБОРКА</span></div>
              <strong>{dashboard.cleaner.toLocaleString('ru-RU')} <em>₽</em></strong>
              <p>За весь период</p>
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
                    <strong>{dashboard.revenue.toLocaleString('ru-RU')} ₽</strong>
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
                {dashboard.shifts.map((shift) => {
                  const name = shift.workerName || 'Без имени'
                  const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
                  return <button key={shift.id} onClick={() => setNotice(`Открыта смена: ${name}`)}>
                    <span className="shift-avatar">{initials}</span>
                    <span className="shift-person"><strong>{name}</strong><small>{new Date(shift.date).toLocaleString('ru-RU')}</small></span>
                    <span className="shift-amount"><strong>{shift.factTotal.toLocaleString('ru-RU')} ₽</strong><small className={shift.difference < 0 ? 'negative' : 'positive'}>{shift.difference === 0 ? 'Точно' : `${shift.difference > 0 ? '+' : '−'} ${Math.abs(shift.difference).toLocaleString('ru-RU')} ₽`}</small></span>
                    <Icon name="arrow" size={15} />
                  </button>
                })}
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
              {dashboard.products.map(([name, item]) => (
                <div className="product-row" key={name}>
                  <strong>{name}</strong>
                  <span>{item.quantity} шт</span>
                  <span>{item.total.toLocaleString('ru-RU')} ₽</span>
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
              {Array.from(new Map(reports.map((report) => [report.workerName || 'Без имени', 0])).keys()).map((name) => {
                const count = reports.filter((report) => (report.workerName || 'Без имени') === name).length
                const max = Math.max(...Array.from(new Map(reports.map((report) => [report.workerName || 'Без имени', reports.filter((item) => (item.workerName || 'Без имени') === (report.workerName || 'Без имени')).length])).values()), 1)
                return (
                <div className="team-row" key={String(name)}>
                  <strong>{name}</strong>
                  <div className="bar"><i style={{ width: `${(count / max) * 100}%` }} /></div>
                  <span>{count} смен</span>
                </div>
                )
              })}
            </article>
          </section>
          </>
          ) : (
            <InnerPage
              active={active}
              isLoggedIn={isLoggedIn}
              onNotice={setNotice}
              categories={categories}
              workers={workers}
              workersLoadError={workersLoadError}
              currentUserName={currentUserName}
              goods={goods}
              goodsCatalog={goodsCatalog}
              reports={reports}
              inventoryFacts={inventoryFacts}
              onInventoryFactChange={(id, value) => setInventoryFacts((current) => ({ ...current, [id]: value }))}
              onInventorySave={saveInventory}
              onShiftSaved={(report) => setReports((current) => [report, ...current])}
              onReorderCategories={(updated) => {
                setCategories(updated)
                saveCustomShiftItems(updated.map((item) => ({ id: String(item.id), label: item.title, tools: item.tools as CustomShiftTool[], fields: item.fields, hiddenByDefault: item.hiddenByDefault })))
              }}
              onToggleCategoryHidden={(id, hidden) => {
                const updated = categories.map((category) => category.id === id ? { ...category, hiddenByDefault: hidden } : category)
                setCategories(updated)
                saveCustomShiftItems(updated.map((item) => ({ id: String(item.id), label: item.title, tools: item.tools as CustomShiftTool[], fields: item.fields, hiddenByDefault: item.hiddenByDefault })))
              }}
              onAddCategory={(title, tools, fields, editingId) => {
                const updated = editingId
                  ? categories.map((category) => category.id === editingId ? { ...category, title, tools, fields } : category)
                  : [...categories, { id: Date.now(), title, tools, fields, hiddenByDefault: false }]
                setCategories(updated)
                saveCustomShiftItems(updated.map((item) => ({ id: String(item.id), label: item.title, tools: item.tools as CustomShiftTool[], fields: item.fields, hiddenByDefault: item.hiddenByDefault })))
              }}
              onDeleteCategory={(id) => {
                const updated = categories.filter((category) => category.id !== id)
                setCategories(updated)
                saveCustomShiftItems(updated.map((item) => ({ id: String(item.id), label: item.title, tools: item.tools as CustomShiftTool[], fields: item.fields, hiddenByDefault: item.hiddenByDefault })))
              }}
            />
          )}
        </div>
      </main>

      {notice && (
        <div className={`toast ${noticeVisible ? 'is-visible' : 'is-hiding'}`} role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice('')}>Закрыть</button>
        </div>
      )}
    </div>
  )
}
