import AsyncStorage from '@react-native-async-storage/async-storage';
import { SavedReport, FineRecord, GoodItem } from '../types';
import { supabase } from './supabase';

const CREDENTIALS_KEY = '@smartshell_credentials';
const DRAFT_KEY = '@shift_draft';
const GOODS_DRAFT_KEY = '@goods_draft';


// ============================================================
// Отчёты
// ============================================================
export const saveReport = async (report: SavedReport): Promise<void> => {
  // Сохраняем локально всегда
  const localHistory = await getLocalHistory();
  const reportTime = new Date(report.date).getTime();
  const workerName = (report.workerName || '').trim().toLocaleLowerCase('ru-RU');
  const duplicateIndex = localHistory.findIndex((savedReport) => {
    const savedWorkerName = (savedReport.workerName || '').trim().toLocaleLowerCase('ru-RU');
    const savedTime = new Date(savedReport.date).getTime();
    return Boolean(workerName) && savedWorkerName === workerName &&
      Number.isFinite(savedTime) && Math.abs(reportTime - savedTime) <= 60 * 60 * 1000;
  });

  if (duplicateIndex >= 0) {
    // Сохраняем прежний id, чтобы upsert заменил запись в Supabase.
    report.id = localHistory[duplicateIndex].id;
    localHistory.splice(duplicateIndex, 1);
  }
  localHistory.unshift(report);
  await AsyncStorage.setItem('@local_history', JSON.stringify(localHistory.slice(0, 100)));

  // Пробуем сохранить в Supabase
  try {
    await supabase.upsert('reports', {
      id: Number(report.id), date: report.date, worker_name: report.workerName || '',
      dash_total: report.dashTotal, dash_cash: report.dashCash, dash_cashless: report.dashCashless,
      fact_total: report.factTotal, fact_cash: report.factCash, fact_cashless: report.factCashless,
      two_percent: report.twoPercent, difference: report.difference, expenses: report.expenses || [],
      goods_taken: report.goodsTaken || [], cash_taken_items: report.cashTakenItems || [],
      custom_values: report.customValues || {},
      cleaner_amount: report.cleanerAmount || 0, fine: report.fine || null,
    }, 'id');
  } catch (e: any) {
    console.log('Save to Supabase failed:', e?.message || e);
    throw e;
  }
};

export const getHistory = async (): Promise<SavedReport[]> => {
  // Сначала Supabase
  try {
    const data = await supabase.select('reports', 'select=*&order=created_at.desc&limit=200');
    if (data && data.length > 0) {
      // Обновляем локальный кэш
      await AsyncStorage.setItem('@local_history', JSON.stringify(data));
      return data.map(mapRowToReport);
    }
  } catch (e: any) {
    console.log('Supabase unavailable, using local cache');
  }

  // Fallback: локальный кэш
  return getLocalHistory();
};

const getLocalHistory = async (): Promise<SavedReport[]> => {
  try {
    const json = await AsyncStorage.getItem('@local_history');
    return json ? JSON.parse(json).map(mapRowToReport) : [];
  } catch {
    return [];
  }
};

const mapRowToReport = (row: any): SavedReport => ({
  id: String(row.id), date: row.date, workerName: row.worker_name || '',
  dashTotal: Number(row.dash_total) || 0, dashCash: Number(row.dash_cash) || 0, dashCashless: Number(row.dash_cashless) || 0,
  factTotal: Number(row.fact_total) || 0, factCash: Number(row.fact_cash) || 0, factCashless: Number(row.fact_cashless) || 0, transfers: Number(row.transfers) || 0,
  twoPercent: Number(row.two_percent) || 0, difference: Number(row.difference) || 0,
  expenses: row.expenses || [], goodsTaken: row.goods_taken || [], customValues: row.custom_values || {},
  cashTakenItems: row.cash_taken_items || [], cleanerAmount: row.cleaner_amount || 0,
  fine: row.fine || undefined, photoBase64: undefined,
  salaryPaid: row.salary_paid || false,
});

export const getUnpaidReports = async (): Promise<SavedReport[]> => {
  try {
    const data = await supabase.select('reports', 'select=*&salary_paid=eq.false&order=created_at.desc&limit=50');
    if (data) return data.map(mapRowToReport);
  } catch (e: any) {}
  return [];
};

// ============================================================
// Сотрудники
// ============================================================
export const getWorkersFromSupabase = async (): Promise<any[]> => {
  try {
    return await supabase.select('workers', 'select=*&order=id.asc') || [];
  } catch { return []; }
};

export const getWorkersWithSettings = async (): Promise<any[]> => {
  const workers = await supabase.select('workers', 'select=*&order=id.asc') || [];
  const error = supabase.getLastError('workers');
  if (error) throw error;
  return workers;
};

export const updateWorkerSettings = async (
  workerId: string, baseSalary: number, calculatePercent: boolean, includeInSalary: boolean
): Promise<void> => {
  await supabase.update('workers', `id=eq.${workerId}`, {
    base_salary: baseSalary,
    calculate_percent: calculatePercent,
    include_in_salary: includeInSalary,
    updated_at: new Date().toISOString(),
  });
};

export const syncWorkersToSupabase = async (workers: any[]): Promise<void> => {
  if (!workers?.length) return;
  try {
    await supabase.upsert('workers', workers.map((w) => ({
      id: parseInt(w.id), phone: w.phone, first_name: w.firstName,
      last_name: w.lastName, middle_name: w.middleName, nickname: w.nickname,
      role: w.roles, updated_at: new Date().toISOString(),
    })));
  } catch {}
};

// ============================================================
// Штрафы
// ============================================================
export const saveFine = async (fine: FineRecord): Promise<void> => {
  try {
    await supabase.insert('fines', {
      id: parseInt(fine.id), worker_name: fine.workerName,
      amount: fine.amount, reason: fine.reason, date: fine.date, paid: fine.paid,
    });
  } catch {}
};

export const getUnpaidFines = async (workerName: string): Promise<FineRecord[]> => {
  try {
    const data = await supabase.select('fines', `select=*&worker_name=eq.${encodeURIComponent(workerName)}&paid=eq.false&order=created_at.desc`);
    return (data || []).map((f: any) => ({
      id: String(f.id), workerName: f.worker_name, amount: f.amount, reason: f.reason, date: f.date, paid: f.paid,
    }));
  } catch { return []; }
};

export const getAllUnpaidFines = async (): Promise<FineRecord[]> => {
  try {
    const data = await supabase.select('fines', 'select=*&paid=eq.false&order=created_at.desc');
    return (data || []).map((f: any) => ({
      id: String(f.id), workerName: f.worker_name, amount: f.amount, reason: f.reason, date: f.date, paid: f.paid,
    }));
  } catch { return []; }
};

// ============================================================
// Выплата зарплаты
// ============================================================
export const markSalaryPaid = async (reportIds: string[], workerName: string, fromDate: string, toDate: string): Promise<void> => {
  for (const id of reportIds) {
    try {
      await supabase.update('reports', `id=eq.${id}`, { salary_paid: true });
    } catch (e: any) {}
  }
};

// ============================================================
// Учётные данные
// ============================================================
export const saveCredentials = async (login: string, password: string): Promise<void> => {
  await AsyncStorage.setItem(CREDENTIALS_KEY, JSON.stringify({ login, password }));
};
export const getCredentials = async (): Promise<{ login: string; password: string } | null> => {
  const json = await AsyncStorage.getItem(CREDENTIALS_KEY);
  return json ? JSON.parse(json) : null;
};
export const removeCredentials = async (): Promise<void> => {
  await AsyncStorage.removeItem(CREDENTIALS_KEY);
};

// ============================================================
// Черновики
// ============================================================
export const saveDraft = async (draft: any): Promise<void> => {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
};
export const getDraft = async (): Promise<any | null> => {
  const json = await AsyncStorage.getItem(DRAFT_KEY);
  return json ? JSON.parse(json) : null;
};
export const clearDraft = async (): Promise<void> => {
  await AsyncStorage.removeItem(DRAFT_KEY);
};
export const saveGoodsDraft = async (goods: any[]): Promise<void> => {
  await AsyncStorage.setItem(GOODS_DRAFT_KEY, JSON.stringify(goods));
};
export const getGoodsDraft = async (): Promise<any[] | null> => {
  const json = await AsyncStorage.getItem(GOODS_DRAFT_KEY);
  return json ? JSON.parse(json) : null;
};
export const clearGoodsDraft = async (): Promise<void> => {
  await AsyncStorage.removeItem(GOODS_DRAFT_KEY);
};

// Инвентаризации
// ============================================================
const INVENTORY_CACHE_KEY = '@inventory_latest';

export const saveInventoryCheck = async (items: GoodItem[]): Promise<void> => {
  const snapshot = items.map((item) => ({
    id: item.id,
    name: item.name,
    shellQuantity: item.shellQuantity,
    factQuantity: item.factQuantity,
  }));
  await AsyncStorage.setItem(INVENTORY_CACHE_KEY, JSON.stringify(snapshot));
  await supabase.insert('inventory_checks', { id: Date.now(), items: snapshot });
};

export const getLatestInventoryCheck = async (): Promise<GoodItem[] | null> => {
  try {
    const data = await supabase.select('inventory_checks', 'select=items&order=checked_at.desc&limit=1');
    if (Array.isArray(data) && Array.isArray(data[0]?.items)) {
      const items = data[0].items as GoodItem[];
      await AsyncStorage.setItem(INVENTORY_CACHE_KEY, JSON.stringify(items));
      return items;
    }
  } catch {}

  try {
    const cached = await AsyncStorage.getItem(INVENTORY_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
};

// Обновить отчёт
export const updateReport = async (reportId: string, data: any): Promise<void> => {
  await supabase.update('reports', `id=eq.${reportId}`, {
    ...data,
    updated_at: new Date().toISOString(),
  });
};

// Получить отчёт по ID
export const getReportById = async (reportId: string): Promise<SavedReport | null> => {
  const data = await supabase.select('reports', `select=*&id=eq.${reportId}`);
  if (data && data.length > 0) return mapRowToReport(data[0]);
  return null;
};

// Удалить отчёт
export const deleteReport = async (reportId: string): Promise<void> => {
  try {
    await supabase.remove('reports', `id=eq.${encodeURIComponent(reportId)}`);
  } catch (e: any) {
    console.log('Ошибка удаления отчёта:', e?.message || e);
    throw e;
  }
};
