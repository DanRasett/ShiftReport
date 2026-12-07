import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

export interface ShiftSettings {
  showWorker: boolean;
  showDash: boolean;
  showFact: boolean;
  showGoodsTaken: boolean;
  showCashTaken: boolean;
  showFine: boolean;
  showOtherExpenses: boolean;
  showPhoto: boolean;
  showCleaner: boolean;
}

export type CustomShiftTool = 'employee' | 'product' | 'input';

export interface CustomShiftField {
  id: string;
  type: CustomShiftTool;
  label: string;
  valueType?: 'text' | 'number';
  includeInTotal?: boolean;
  multiple?: boolean;
  defaultQuantity?: number;
  products?: { id: string; title: string; quantity: number }[];
}

export interface CustomShiftItem {
  id: string;
  label: string;
  tools?: CustomShiftTool[];
  fields?: CustomShiftField[];
  hiddenByDefault?: boolean;
}

let currentClubId: string | null = null;
export const setSettingsClubId = (clubId: string | null) => { currentClubId = clubId; };
const getClubId = () => currentClubId || 'legacy';
const getItemsKey = () => `@custom_shift_items:${getClubId()}`;

export const defaultSettings: ShiftSettings = {
  showWorker: true, showDash: true, showFact: true,
  showGoodsTaken: true, showCashTaken: true, showFine: true,
  showOtherExpenses: true, showPhoto: true, showCleaner: true,
};

export const getSettings = async (): Promise<ShiftSettings> => {
  try {
    const data = await supabase.select('settings', `select=*&club_id=eq.${encodeURIComponent(getClubId())}`);
    if (data && data.length > 0) {
      const s = data[0];
      return {
        showWorker: s.show_worker ?? true, showDash: s.show_dash ?? true, showFact: s.show_fact ?? true,
        showGoodsTaken: s.show_goods_taken ?? true, showCashTaken: s.show_cash_taken ?? true, showFine: s.show_fine ?? true,
        showOtherExpenses: s.show_other_expenses ?? true, showPhoto: s.show_photo ?? true, showCleaner: s.show_cleaner ?? true,
      };
    }
  } catch (e) {}
  return defaultSettings;
};

export const saveSettings = async (settings: ShiftSettings): Promise<void> => {
  try {
    await supabase.upsert('settings', {
      id: 1, club_id: getClubId(),
      show_worker: settings.showWorker, show_dash: settings.showDash, show_fact: settings.showFact,
      show_goods_taken: settings.showGoodsTaken, show_cash_taken: settings.showCashTaken, show_fine: settings.showFine,
      show_other_expenses: settings.showOtherExpenses, show_photo: settings.showPhoto, show_cleaner: settings.showCleaner,
      updated_at: new Date().toISOString(),
    }, 'club_id');
  } catch (e) {}
};

export const getCustomShiftItems = async (): Promise<CustomShiftItem[]> => {
  try {
    const data = await supabase.select('settings', `select=custom_shift_items&club_id=eq.${encodeURIComponent(getClubId())}`);
    const remoteItems = data?.[0]?.custom_shift_items;
    if (Array.isArray(remoteItems)) {
      const items = remoteItems.filter((item): item is CustomShiftItem => Boolean(item?.id && item?.label));
      await AsyncStorage.setItem(getItemsKey(), JSON.stringify(items));
      return items;
    }
  } catch {}

  try {
    const saved = await AsyncStorage.getItem(getItemsKey());
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is CustomShiftItem => Boolean(item?.id && item?.label))
      : [];
  } catch {
    return [];
  }
};

export const getCustomShiftFields = (item: CustomShiftItem): CustomShiftField[] => {
  if (item.fields?.length) return item.fields;

  const legacyTools: CustomShiftTool[] = item.tools?.length ? item.tools : ['input'];
  return legacyTools.map((type, index) => ({
    id: `${item.id}-${type}-${index}`,
    type,
    label: type === 'employee' ? 'Сотрудник' : type === 'product' ? 'Товар' : 'Поле ввода',
    valueType: 'text',
    multiple: type === 'product' ? true : undefined,
    defaultQuantity: type === 'product' ? 1 : undefined,
  }));
};

export const getCustomShiftTotal = (
  items: CustomShiftItem[],
  values: Record<string, string>,
): number => items.reduce((total, item) => total + getCustomShiftFields(item).reduce((fieldTotal, field) => {
  if (field.type !== 'input' || field.valueType !== 'number' || !field.includeInTotal) return fieldTotal;
  return fieldTotal + (values[field.id] || '').split('\n').reduce((sum, value) => sum + (parseFloat(value.replace(',', '.')) || 0), 0);
}, 0), 0);

export const saveCustomShiftItems = async (items: CustomShiftItem[]): Promise<void> => {
  await AsyncStorage.setItem(getItemsKey(), JSON.stringify(items));
  await supabase.upsert('settings', {
    id: 1, club_id: getClubId(),
    custom_shift_items: items,
    updated_at: new Date().toISOString(),
  }, 'club_id');
};
