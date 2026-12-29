import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Alert, Image, ActionSheetIOS, Platform, Share,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { ShiftForm, SavedReport, FineRecord } from '../types';
import { calculateShift } from '../utils/calculations';
import { saveDraft, getDraft, clearDraft, getWorkersFromSupabase, saveFine, getUnpaidFines, saveReport } from '../utils/storage';
import {
  getShiftData, isShellLoggedIn, getCurrentWorker, getGoodsWithPrices, getUserRole,
} from '../utils/smartshell';
import { useAuth } from '../utils/AuthContext';
import { useIsFocused } from '@react-navigation/native';
import PickerModal from '../components/PickerModal';
import { CustomShiftItem, getCustomShiftFields, getCustomShiftItems, getCustomShiftTotal, getSettings, ShiftSettings } from '../utils/settings';
import { COLORS } from '../theme';
import Animated from 'react-native-reanimated';
import { screenEntrance, useScreenMotion, useScreenMotionKey } from '../utils/screenMotion';
import DesignHeader from '../components/DesignHeader';
import { formatGoodsTakenText, formatWriteOffGoodsText } from '../utils/export';

const formatNum = (n: number) => n.toLocaleString('ru-RU');

const copyReportText = async (text: string): Promise<boolean> => {
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else if (typeof document !== 'undefined') {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error('document.execCommand(copy) returned false');
      } else {
        throw new Error('Clipboard API is unavailable');
      }
    } else {
      await Clipboard.setStringAsync(text);
    }
    return true;
  } catch (error) {
    console.warn('Не удалось скопировать отчёт в буфер обмена', error);
    return false;
  }
};

const buildReportText = (
  form: ShiftForm, calc: ReturnType<typeof calculateShift>, workerName: string,
  goodsTaken: { workerName: string; goodsName: string; quantity: string; price: string }[],
  cashTaken: { workerName: string; amount: string }[],
  fineAmount: string, fineReason: string, isManager: boolean,
  cleanerAmount: string, transfers: string, customItems: CustomShiftItem[],
  customValues: Record<string, string>,
) => {
  const expensesText = form.expenses.filter(e => e.name.trim() || e.description.trim()).map(e => `${e.name}: ${e.description}`).join('\n');
  const normalizedGoods = goodsTaken.filter(g => g.workerName.trim() && g.goodsName.trim()).map(g => ({ workerName: g.workerName, name: g.goodsName, quantity: parseInt(g.quantity) || 0, price: parseInt(g.price) || 0 }));
  const goodsText = formatGoodsTakenText(normalizedGoods);
  const cashText = cashTaken.filter(c => c.workerName.trim() && c.amount.trim()).map(c => `${c.workerName}: ${formatNum(parseInt(c.amount) || 0)} ₽`).join('\n');
  const diffText = calc.difference > 0 ? `Пересдача: +${formatNum(calc.difference)} ₽` : calc.difference < 0 ? `Недостача: ${formatNum(calc.difference)} ₽` : 'Ровно';
  const percentLabel = calc.factTotal > 10000 ? '3%' : '2%';
  const customText = customItems
    .map(item => {
      const values = [customValues[item.id], customValues[`${item.id}:employee`], customValues[`${item.id}:product`]]
        .filter((value): value is string => Boolean(value?.trim()))
        .map(value => value.trim());
      return values.length ? `${item.label}: ${values.join(', ')}` : '';
    })
    .filter(Boolean)
    .join('\n');

  let text = `Сдача смены\nСотрудник: ${workerName || '—'}\n---\nДэш: ${formatNum(calc.dashTotal)}\nНал: ${formatNum(parseFloat(form.dashCash) || 0)}\nКарта: ${formatNum(parseFloat(form.dashCashless) || 0)}\n---\nФакт: ${formatNum(calc.factTotal)}\nНал: ${formatNum(parseFloat(form.factCash) || 0)}\nКарта: ${formatNum(parseFloat(form.factCashless) || 0)}\nПереводы: ${transfers ? formatNum(parseInt(transfers)) : '0'} ₽\nУборщица: ${cleanerAmount ? formatNum(parseInt(cleanerAmount)) : '0'} ₽\n---\nВзято товарами:\n${goodsText}\nВзято деньгами:\n${cashText || '—'}\n---\nТовары для списания:\n${formatWriteOffGoodsText(normalizedGoods)}\n---\nРасходы (старые):\n${expensesText || '—'}`;
  if (isManager) text += `\n---\nШтраф: ${fineAmount ? formatNum(parseInt(fineAmount)) + ' ₽ — ' + (fineReason || 'Не указана') : 'Нет'}`;
  if (customText) text += `\n---\nДополнительно:\n${customText}`;
  text += `\n---\n${percentLabel}: ${formatNum(calc.twoPercent)}\n---\n${diffText}`;
  return text;
};

export default function ShiftScreen() {
  const { isLoggedIn } = useAuth();
  const isFocused = useIsFocused();
  const screenMotionStyle = useScreenMotion();
  const screenMotionKey = useScreenMotionKey();

  const [form, setForm] = useState<ShiftForm>({ dashCash: '', dashCashless: '', factCash: '', factCashless: '', transfers: '', expenses: [{ id: '1', name: '', description: '' }] });
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [smartShellLoaded, setSmartShellLoaded] = useState(false);
  const [workerName, setWorkerName] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [goodsTaken, setGoodsTaken] = useState<{ workerName: string; goodsName: string; quantity: string; price: string }[]>([{ workerName: '', goodsName: '', quantity: '', price: '' }]);
  const [cashTaken, setCashTaken] = useState<{ workerName: string; amount: string }[]>([{ workerName: '', amount: '' }]);
  const [cleanerAmount, setCleanerAmount] = useState('');
  const [fineAmount, setFineAmount] = useState('');
  const [fineReason, setFineReason] = useState('');
  const [settings, setSettings] = useState<ShiftSettings | null>(null);
  const [customItems, setCustomItems] = useState<CustomShiftItem[]>([]);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [isActiveOperator, setIsActiveOperator] = useState(false);
  const [unpaidFines, setUnpaidFines] = useState<FineRecord[]>([]);
  const [workers, setWorkers] = useState<{ id: string; name: string }[]>([]);
  const [goodsList, setGoodsList] = useState<{ id: string; title: string; cost: number }[]>([]);
  const [showWorkerPicker, setShowWorkerPicker] = useState(false);
  const [showGoodsPicker, setShowGoodsPicker] = useState(false);
  const [currentGoodsIndex, setCurrentGoodsIndex] = useState<number | null>(null);
  const [currentPickerTarget, setCurrentPickerTarget] = useState<'worker' | 'goodsWorker' | 'cashWorker' | 'customWorker' | 'customProduct' | null>(null);
  const [currentCustomPickerId, setCurrentCustomPickerId] = useState<string | null>(null);
  const userRoles = useRef<string[]>([]);

  const cashTakenTotal = cashTaken.reduce((sum, c) => sum + (parseInt(c.amount) || 0), 0);
  const customTotal = getCustomShiftTotal(customItems, customValues);
  const calc = calculateShift(form, parseInt(cleanerAmount) || 0, cashTakenTotal, customTotal);
  const isManager = () => userRoles.current.some(r => r.toLowerCase().includes('manager') || r.toLowerCase().includes('owner') || r.toLowerCase().includes('admin'));
  const showAllBlocks = !isManager() || isActiveOperator;

  useEffect(() => { loadDraft(); loadShiftSettings(); }, []);
  useEffect(() => { if (isFocused) loadShiftSettings(); }, [isFocused]);
  useEffect(() => { const t = setTimeout(() => saveDraft({ form, workerName, goodsTaken, cashTaken, cleanerAmount, fineAmount, fineReason, customValues }), 500); return () => clearTimeout(t); }, [form, workerName, goodsTaken, cashTaken, cleanerAmount, fineAmount, fineReason, customValues]);
  useEffect(() => { if (isLoggedIn && isShellLoggedIn()) { fetchAllData(); setAutoRefresh(true); } }, [isLoggedIn]);
  useEffect(() => {
    if (!autoRefresh || !isShellLoggedIn()) return;
    const i = setInterval(async () => { try { const d = await getShiftData(); if (d) setForm(p => ({ ...p, dashCash: String(d.cash), dashCashless: String(d.cashless) })); } catch (e) {} }, 15000);
    return () => clearInterval(i);
  }, [autoRefresh]);

  const loadDraft = async () => {
    const d = await getDraft();
    if (d) {
      if (d.form) setForm(d.form);
      if (d.workerName) setWorkerName(d.workerName);
      if (d.goodsTaken) setGoodsTaken(d.goodsTaken);
      if (d.cashTaken) setCashTaken(d.cashTaken);
      if (d.cleanerAmount) setCleanerAmount(d.cleanerAmount);
      if (d.fineAmount) setFineAmount(d.fineAmount);
      if (d.fineReason) setFineReason(d.fineReason);
      if (d.customValues) setCustomValues(d.customValues);
    }
  };

  const loadShiftSettings = async () => {
    const [savedSettings, savedCustomItems] = await Promise.all([getSettings(), getCustomShiftItems()]);
    setSettings(savedSettings);
    setCustomItems(savedCustomItems);
  };

  const fetchAllData = async () => {
    const [shiftResult, workersResult, rolesResult, goodsResult] = await Promise.allSettled([
      getShiftData(),
      getWorkersFromSupabase(),
      getUserRole(),
      getGoodsWithPrices(),
    ]);

    if (shiftResult.status === 'fulfilled') {
      const data = shiftResult.value;
      if (data) {
        setForm(p => ({ ...p, dashCash: String(data.cash), dashCashless: String(data.cashless) }));
        setSmartShellLoaded(true);
      } else {
        console.warn('SmartShell не вернул данные текущей смены');
        setSmartShellLoaded(false);
      }
    } else {
      console.error('Не удалось загрузить дэш из SmartShell:', shiftResult.reason);
      setSmartShellLoaded(false);
    }

    const workers = workersResult.status === 'fulfilled' ? workersResult.value : [];
    const roles = rolesResult.status === 'fulfilled' ? rolesResult.value : [];
    const goods = goodsResult.status === 'fulfilled' ? goodsResult.value : [];
    setWorkers(workers.map((x: any) => ({ id: String(x.id), name: [x.first_name, x.last_name].filter(Boolean).join(' ') || x.nickname || String(x.id) })));
    userRoles.current = roles;
    setIsActiveOperator(roles.some(r => r.toLowerCase().includes('active_operator')));
    const ao = workers.find((x: any) => x.role && x.role.toLowerCase().includes('active_operator'));
    if (ao) { const fn = [ao.first_name, ao.last_name].filter(Boolean).join(' '); if (fn) setWorkerName(fn); }
    else {
      try { const cw = await getCurrentWorker(); if (cw) setWorkerName(cw); } catch (e) { console.warn('Не удалось получить текущего сотрудника', e); }
    }
    setGoodsList(goods);
  };

  const updateExpense = (id: string, field: 'name' | 'description', v: string) => {
    setForm(p => { const ex = p.expenses.map(e => e.id === id ? { ...e, [field]: v } : e); if (ex[ex.length - 1].name.trim() || ex[ex.length - 1].description.trim()) ex.push({ id: String(Date.now()), name: '', description: '' }); return { ...p, expenses: ex }; });
  };
  const removeExpense = (id: string) => setForm(p => { const ex = p.expenses.filter(e => e.id !== id); if (!ex.length) ex.push({ id: String(Date.now()), name: '', description: '' }); return { ...p, expenses: ex }; });

  const addGoodsTaken = () => setGoodsTaken([...goodsTaken, { workerName: '', goodsName: '', quantity: '', price: '' }]);
  const updateGoodsTaken = (i: number, f: string, v: string) => setGoodsTaken(p => p.map((item, idx) => idx === i ? { ...item, [f]: v } : item));
  const removeGoodsTaken = (i: number) => setGoodsTaken(p => p.filter((_, idx) => idx !== i));
  const addCashTaken = () => setCashTaken([...cashTaken, { workerName: '', amount: '' }]);
  const updateCashTaken = (i: number, f: string, v: string) => setCashTaken(p => p.map((item, idx) => idx === i ? { ...item, [f]: v } : item));
  const removeCashTaken = (i: number) => setCashTaken(p => p.filter((_, idx) => idx !== i));

  const selectWorker = (item: { id: string; label: string }) => {
    if (currentPickerTarget === 'worker') setWorkerName(item.label);
    else if (currentPickerTarget === 'goodsWorker' && currentGoodsIndex !== null) updateGoodsTaken(currentGoodsIndex, 'workerName', item.label);
    else if (currentPickerTarget === 'cashWorker') {
      setCashTaken(prev => { const updated = [...prev]; const emptyIndex = updated.findIndex(c => !c.workerName.trim()); if (emptyIndex >= 0) updated[emptyIndex] = { ...updated[emptyIndex], workerName: item.label }; return updated; });
    }
    else if (currentPickerTarget === 'customWorker' && currentCustomPickerId) {
      setCustomValues(prev => ({ ...prev, [`${currentCustomPickerId}:employee`]: item.label }));
    }
    setShowWorkerPicker(false); setCurrentPickerTarget(null);
    setCurrentCustomPickerId(null);
    if (item.label) getUnpaidFines(item.label).then(setUnpaidFines);
  };
  const selectGoodsItem = (item: { id: string; label: string; sublabel?: string }) => {
    if (currentGoodsIndex !== null) { const g = goodsList.find(x => x.id === item.id); updateGoodsTaken(currentGoodsIndex, 'goodsName', item.label); if (g) updateGoodsTaken(currentGoodsIndex, 'price', String(g.cost)); setCurrentGoodsIndex(null); }
    if (currentPickerTarget === 'customProduct' && currentCustomPickerId) {
      setCustomValues(prev => ({ ...prev, [`${currentCustomPickerId}:product`]: item.label }));
    }
    setShowGoodsPicker(false);
    setCurrentPickerTarget(null);
    setCurrentCustomPickerId(null);
  };
  const openGoodsPicker = (i: number) => { setCurrentGoodsIndex(i); setShowGoodsPicker(true); };

  const handleIssueFine = async () => {
    const a = parseInt(fineAmount) || 0; if (a <= 0) { Alert.alert('Ошибка', 'Введите сумму'); return; } if (!workerName.trim()) { Alert.alert('Ошибка', 'Выберите сотрудника'); return; }
    await saveFine({ id: String(Date.now()), workerName, amount: a, reason: fineReason || 'Не указана', date: new Date().toISOString(), paid: false });
    getUnpaidFines(workerName).then(setUnpaidFines); setFineAmount(''); setFineReason(''); Alert.alert('Готово', `Штраф ${a} ₽ выписан ${workerName}`);
  };

  const pickFromCamera = async () => {
    const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) { Alert.alert('Нет доступа'); return; }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.3, base64: true });
    if (!r.canceled && r.assets[0]) { const m = await ImageManipulator.manipulateAsync(r.assets[0].uri, [{ resize: { width: 400 } }], { compress: 0.3, format: ImageManipulator.SaveFormat.JPEG, base64: true }); setPhotoUri(m.uri); setPhotoBase64(m.base64 || null); }
  };
  const pickFromGallery = async () => {
    const p = await ImagePicker.requestMediaLibraryPermissionsAsync(); if (!p.granted) { Alert.alert('Нет доступа'); return; }
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.3, base64: true });
    if (!r.canceled && r.assets[0]) { const m = await ImageManipulator.manipulateAsync(r.assets[0].uri, [{ resize: { width: 400 } }], { compress: 0.3, format: ImageManipulator.SaveFormat.JPEG, base64: true }); setPhotoUri(m.uri); setPhotoBase64(m.base64 || null); }
  };
  const showPhotoOptions = () => {
    if (Platform.OS === 'ios') ActionSheetIOS.showActionSheetWithOptions({ options: ['Камера', 'Галерея', 'Отмена'], cancelButtonIndex: 2 }, i => { if (i === 0) pickFromCamera(); if (i === 1) pickFromGallery(); });
    else Alert.alert('Фото', 'Выберите', [{ text: 'Камера', onPress: pickFromCamera }, { text: 'Галерея', onPress: pickFromGallery }, { text: 'Отмена', style: 'cancel' }]);
  };

  const handleShare = async () => {
    if (!form.factCash && !form.factCashless) { Alert.alert('Ошибка', 'Заполните Факт'); return; }
    setSending(true); setAutoRefresh(false);
    try {
      const text = buildReportText(form, calc, workerName, goodsTaken, cashTaken, fineAmount, fineReason, isManager(), cleanerAmount, form.transfers || '', customItems, customValues);
      const fe = form.expenses.filter(e => e.name.trim() || e.description.trim());
      const rid = Date.now() * 1000 + Math.floor(Math.random() * 1000);
      const report: SavedReport = {
        id: String(rid), date: new Date().toISOString(), workerName,
        dashTotal: calc.dashTotal, dashCash: parseFloat(form.dashCash) || 0, dashCashless: parseFloat(form.dashCashless) || 0,
        factTotal: calc.factTotal, factCash: parseFloat(form.factCash) || 0, factCashless: parseFloat(form.factCashless) || 0,
        expenses: fe.map(e => ({ name: e.name, description: e.description })), twoPercent: calc.twoPercent, difference: calc.difference,
        photoBase64: photoBase64 || undefined,
        goodsTaken: goodsTaken.filter(g => g.workerName.trim() && g.goodsName.trim()).map(g => ({ workerName: g.workerName, name: g.goodsName, quantity: parseInt(g.quantity) || 0, price: parseInt(g.price) || 0 })),
        cashTakenItems: cashTaken.filter(c => c.workerName.trim() && c.amount.trim()).map(c => ({ workerName: c.workerName, amount: parseInt(c.amount) || 0 })),
        customValues,
        cleanerAmount: parseInt(cleanerAmount) || 0,
        transfers: parseInt(form.transfers) || 0,
        fine: isManager() && parseInt(fineAmount) > 0 ? { amount: parseInt(fineAmount), reason: fineReason || 'Не указана' } : undefined,
      };
      await saveReport(report);
      await saveDraft({}); await clearDraft();
      await copyReportText(text);
      try {
        if (photoUri) await Sharing.shareAsync(photoUri, { mimeType: 'image/jpeg', dialogTitle: text });
        else if (Platform.OS === 'web') {
          const webNavigator = typeof navigator !== 'undefined'
            ? navigator as Navigator & { share?: (data: { title: string; text: string }) => Promise<void> }
            : null;
          if (webNavigator?.share) {
            await webNavigator.share({ title: 'Отчёт о смене', text });
          }
        } else {
          await Share.share({ message: text });
        }
      } catch (shareError) {
        console.warn('Меню отправки закрыто или недоступно', shareError);
      }
      setForm({ dashCash: '', dashCashless: '', factCash: '', factCashless: '', transfers: '', expenses: [{ id: String(Date.now()), name: '', description: '' }] });
      setPhotoUri(null); setPhotoBase64(null); setGoodsTaken([{ workerName: '', goodsName: '', quantity: '', price: '' }]); setCashTaken([{ workerName: '', amount: '' }]);
      setCleanerAmount(''); setFineAmount(''); setFineReason(''); setCustomValues({});
      setTimeout(() => { setAutoRefresh(true); fetchAllData(); }, 2000);
    } catch (error: any) {
      Alert.alert('Не удалось отправить отчёт', 'Проверьте подключение к интернету и повторите попытку.');
      console.warn('Ошибка отправки отчёта', error);
      setAutoRefresh(true);
    } finally {
      setSending(false);
    }
  };

  const diffLabel = calc.difference > 0 ? `Пересдача: +${formatNum(calc.difference)} ₽` : calc.difference < 0 ? `Недостача: ${formatNum(calc.difference)} ₽` : 'Ровно';
  const diffColor = calc.difference >= 0 ? COLORS.green : COLORS.red;
  const diffBg = calc.difference >= 0 ? COLORS.greenBg : COLORS.redBg;
  const pctLabel = calc.factTotal > 10000 ? '3%' : '2%';

  return (
    <Animated.ScrollView key={screenMotionKey} style={[styles.container, screenMotionStyle]} keyboardShouldPersistTaps="handled">
      <Animated.View entering={screenEntrance(0)}><DesignHeader eyebrow="ОТЧЁТ / НОВАЯ СМЕНА" title="Сдать смену" subtitle="Заполните показатели и проверьте итог перед отправкой." /></Animated.View>
      <Animated.View entering={screenEntrance(70)}>
      {settings?.showWorker !== false && (
        <View style={styles.card}><Text style={styles.cardTitle}>Сотрудник</Text><TouchableOpacity style={styles.pickerBtn} onPress={() => { setCurrentPickerTarget('worker'); setShowWorkerPicker(true); }}><Text style={[styles.pickerBtnText, !workerName && { color: COLORS.textDim }]}>{workerName || 'Выберите'}</Text><Text style={styles.pickerArrow}>▼</Text></TouchableOpacity></View>
      )}
      {settings?.showDash !== false && (
        <View style={styles.card}><Text style={styles.cardTitle}>Дэш</Text><View style={styles.row}><View style={styles.field}><Text style={styles.label}>Нал</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={form.dashCash} onChangeText={v => setForm({ ...form, dashCash: v })} /></View><View style={styles.field}><Text style={styles.label}>Карта</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={form.dashCashless} onChangeText={v => setForm({ ...form, dashCashless: v })} /></View></View><Text style={styles.totalRow}>Итого: <Text style={styles.totalNum}>{formatNum(calc.dashTotal)} ₽</Text></Text>{!smartShellLoaded && isLoggedIn && <TouchableOpacity style={styles.smartShellBtn} onPress={fetchAllData}><Text style={styles.smartShellBtnText}>Загрузить из SmartShell</Text></TouchableOpacity>}{smartShellLoaded && <View style={styles.loadedBadge}><Text style={styles.loadedBadgeText}>SmartShell подключён</Text></View>}</View>
      )}
      {isManager() && !isActiveOperator && (
        <View style={styles.card}><Text style={styles.cardTitle}>Выписать штраф</Text><View style={styles.row}><View style={styles.field}><Text style={styles.label}>Сумма</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={fineAmount} onChangeText={setFineAmount} /></View><View style={styles.field}><Text style={styles.label}>Причина</Text><TextInput style={styles.input} placeholder="За что" placeholderTextColor={COLORS.textDim} value={fineReason} onChangeText={setFineReason} /></View></View><TouchableOpacity style={[styles.shareBtn, { marginTop: 12 }]} onPress={handleIssueFine}><Text style={styles.shareBtnText}>Выписать штраф</Text></TouchableOpacity>{unpaidFines.length > 0 && (<View style={styles.finesList}><Text style={styles.finesTitle}>Неоплаченные штрафы:</Text>{unpaidFines.map(f => (<View key={f.id} style={styles.fineRow}><Text style={styles.fineText}>{new Date(f.date).toLocaleDateString('ru-RU')} | {formatNum(f.amount)} ₽ | {f.reason}</Text></View>))}<View style={styles.fineTotal}><Text style={styles.fineTotalText}>Итого: {formatNum(unpaidFines.reduce((s, f) => s + f.amount, 0))} ₽</Text></View></View>)}</View>
      )}
      {showAllBlocks && (
        <>
          {settings?.showFact !== false && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Факт</Text>
              <View style={styles.row}>
                <View style={styles.field}><Text style={styles.label}>Нал</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={form.factCash} onChangeText={v => setForm({ ...form, factCash: v })} /></View>
                <View style={styles.field}><Text style={styles.label}>Карта</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={form.factCashless} onChangeText={v => setForm({ ...form, factCashless: v })} /></View>
              </View>
              <View style={[styles.row, { marginTop: 12 }]}>
                <View style={styles.field}><Text style={styles.label}>Переводы</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={form.transfers || ''} onChangeText={v => setForm({ ...form, transfers: v })} /></View>
              </View>
              <Text style={styles.totalRow}>Итого: <Text style={styles.totalNum}>{formatNum(calc.factTotal)} ₽</Text></Text>
            </View>
          )}

          {settings?.showCleaner !== false && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Уборщица</Text>
              <TextInput style={styles.input} keyboardType="numeric" placeholder="Сумма" placeholderTextColor={COLORS.textDim} value={cleanerAmount} onChangeText={setCleanerAmount} />
            </View>
          )}

          {customItems.length > 0 && (
            <View style={styles.card}>
              <View style={styles.customHeader}>
                <Text style={styles.cardTitle}>Дополнительные пункты</Text>
                <Text style={styles.customCount}>{String(customItems.length).padStart(2, '0')}</Text>
              </View>
              {customItems.map((item, index) => {
                const tools = item.tools?.length ? item.tools : ['input'];
                return (
                  <View key={item.id} style={index > 0 ? styles.customFieldSpacing : undefined}>
                    <Text style={styles.label}>{item.label}</Text>
                    {tools.includes('employee') && <TouchableOpacity style={styles.pickerBtn} onPress={() => { setCurrentPickerTarget('customWorker'); setCurrentCustomPickerId(item.id); setShowWorkerPicker(true); }}><Text style={[styles.pickerBtnText, !customValues[`${item.id}:employee`] && { color: COLORS.textDim }]}>{customValues[`${item.id}:employee`] || 'Выберите сотрудника'}</Text><Text style={styles.pickerArrow}>▼</Text></TouchableOpacity>}
                    {tools.includes('product') && <TouchableOpacity style={[styles.pickerBtn, { marginTop: 8 }]} onPress={() => { setCurrentPickerTarget('customProduct'); setCurrentCustomPickerId(item.id); setShowGoodsPicker(true); }}><Text style={[styles.pickerBtnText, !customValues[`${item.id}:product`] && { color: COLORS.textDim }]}>{customValues[`${item.id}:product`] || 'Выберите товар'}</Text><Text style={styles.pickerArrow}>▼</Text></TouchableOpacity>}
                    {getCustomShiftFields(item).filter(field => field.type === 'input').map((field) => <TextInput key={field.id} style={[styles.input, (tools.includes('employee') || tools.includes('product')) && { marginTop: 8 }]} keyboardType={field.valueType === 'number' ? 'numeric' : 'default'} placeholder={field.label} placeholderTextColor={COLORS.textDim} value={customValues[field.id] || ''} onChangeText={value => setCustomValues(current => ({ ...current, [field.id]: value }))} />)}
                  </View>
                );
              })}
            </View>
          )}

          {settings?.showGoodsTaken !== false && (
            <View style={styles.card}><Text style={styles.cardTitle}>Взято товарами под зарплату</Text>
              {goodsTaken.map((item, index) => (
                <View key={index} style={styles.goodsRow}>
                  <TouchableOpacity style={styles.pickerField} onPress={() => { setCurrentPickerTarget('goodsWorker'); setCurrentGoodsIndex(index); setShowWorkerPicker(true); }}><Text style={[styles.pickerText, !item.workerName && { color: COLORS.textDim }]}>{item.workerName || 'Кто'}</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.pickerField} onPress={() => openGoodsPicker(index)}><Text style={[styles.pickerText, !item.goodsName && { color: COLORS.textDim }]}>{item.goodsName || 'Товар'}</Text></TouchableOpacity>
                  <View style={styles.expenseSmall}><TextInput style={styles.input} placeholder="Кол" keyboardType="numeric" selectTextOnFocus value={item.quantity} onChangeText={v => updateGoodsTaken(index, 'quantity', v)} /></View>
                  <View style={styles.expenseSmall}><Text style={styles.priceText}>{formatNum((parseInt(item.quantity) || 1) * (parseInt(item.price) || 0))} ₽</Text></View>
                  <TouchableOpacity style={styles.removeBtn} onPress={() => removeGoodsTaken(index)}><Text style={styles.removeBtnText}>✕</Text></TouchableOpacity>
                </View>
              ))}<TouchableOpacity style={styles.addBtn} onPress={addGoodsTaken}><Text style={styles.addBtnText}>+ Добавить</Text></TouchableOpacity></View>
          )}
          {settings?.showCashTaken !== false && (
            <View style={styles.card}><Text style={styles.cardTitle}>Взято деньгами из кассы</Text>
              {cashTaken.map((item, index) => (
                <View key={index} style={styles.expenseRow}>
                  <TouchableOpacity style={styles.pickerField} onPress={() => { setCurrentPickerTarget('cashWorker'); setShowWorkerPicker(true); }}><Text style={[styles.pickerText, !item.workerName && { color: COLORS.textDim }]}>{item.workerName || 'Кто'}</Text></TouchableOpacity>
                  <View style={styles.expenseSmall}><TextInput style={styles.input} placeholder="Сумма" keyboardType="numeric" value={item.amount} onChangeText={v => updateCashTaken(index, 'amount', v)} /></View>
                  <TouchableOpacity style={styles.removeBtn} onPress={() => removeCashTaken(index)}><Text style={styles.removeBtnText}>✕</Text></TouchableOpacity>
                </View>
              ))}<TouchableOpacity style={styles.addBtn} onPress={addCashTaken}><Text style={styles.addBtnText}>+ Добавить</Text></TouchableOpacity></View>
          )}
          {settings?.showFine !== false && isManager() && isActiveOperator && (<View style={styles.card}><Text style={styles.cardTitle}>Штраф</Text><View style={styles.row}><View style={styles.field}><Text style={styles.label}>Сумма</Text><TextInput style={styles.input} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={fineAmount} onChangeText={setFineAmount} /></View><View style={styles.field}><Text style={styles.label}>Причина</Text><TextInput style={styles.input} placeholder="За что" placeholderTextColor={COLORS.textDim} value={fineReason} onChangeText={setFineReason} /></View></View></View>)}
          {settings?.showOtherExpenses !== false && (
            <View style={styles.card}><Text style={styles.cardTitle}>Прочие расходы</Text>
              {form.expenses.map((exp, i) => { const last = i === form.expenses.length - 1; const has = exp.name.trim() || exp.description.trim(); return (<View key={exp.id} style={styles.expenseRow}><View style={styles.expenseName}><TextInput style={styles.input} placeholder="Имя" placeholderTextColor={COLORS.textDim} value={exp.name} onChangeText={v => updateExpense(exp.id, 'name', v)} /></View><View style={styles.expenseDesc}><TextInput style={styles.input} placeholder="2к, 1 френч..." placeholderTextColor={COLORS.textDim} value={exp.description} onChangeText={v => updateExpense(exp.id, 'description', v)} /></View>{(!last || !has) ? <TouchableOpacity style={styles.removeBtn} onPress={() => removeExpense(exp.id)}><Text style={styles.removeBtnText}>✕</Text></TouchableOpacity> : <View style={styles.removeBtn} />}</View>); })}
              {settings?.showPhoto !== false && (<View style={styles.photoSection}><TouchableOpacity style={styles.photoBtn} onPress={showPhotoOptions}><Text style={styles.photoBtnText}>{photoUri ? 'Заменить фото' : 'Добавить фото чека'}</Text></TouchableOpacity>{photoUri && <View style={styles.photoPreview}><Image source={{ uri: photoUri }} style={styles.photoImage} /><TouchableOpacity style={styles.photoRemove} onPress={() => { setPhotoUri(null); setPhotoBase64(null); }}><Text style={styles.photoRemoveText}>Удалить фото</Text></TouchableOpacity></View>}</View>)}
            </View>
          )}
          <View style={[styles.resultCard, { backgroundColor: diffBg, borderColor: diffColor }]}><View style={styles.resultRow}><Text style={styles.resultLabel}>{pctLabel} от Факта</Text><Text style={styles.resultValue}>{formatNum(calc.twoPercent)} ₽</Text></View><View style={[styles.divider, { backgroundColor: diffColor }]} /><View style={styles.resultRow}><Text style={styles.resultLabel}>{diffLabel.split(':')[0]}</Text><Text style={[styles.resultValue, { color: diffColor }]}>{diffLabel.split(': ')[1] || diffLabel}</Text></View></View>
          <TouchableOpacity
            style={({ pressed }) => [styles.shareBtn, pressed && styles.shareBtnPressed, sending && styles.shareBtnSending]}
            onPress={handleShare}
            disabled={sending}
            activeOpacity={0.8}
          >
            <Text style={styles.shareBtnText}>{sending ? 'Отправка...' : 'Отправить отчёт'}</Text>
          </TouchableOpacity>
        </>
      )}
      </Animated.View>
      <PickerModal visible={showWorkerPicker} title="Выберите сотрудника" items={workers.map(w => ({ id: w.id, label: w.name }))} onSelect={selectWorker} onClose={() => { setShowWorkerPicker(false); setCurrentPickerTarget(null); setCurrentCustomPickerId(null); }} />
      <PickerModal visible={showGoodsPicker} title="Выберите товар" items={goodsList.map(g => ({ id: g.id, label: g.title, sublabel: `${g.cost} ₽` }))} onSelect={selectGoodsItem} onClose={() => { setShowGoodsPicker(false); setCurrentGoodsIndex(null); setCurrentPickerTarget(null); setCurrentCustomPickerId(null); }} />
      <View style={{ height: 40 }} />
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 18 },
  pageHeader: { paddingVertical: 16, marginBottom: 10 },
  eyebrow: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 9 },
  pageTitle: { color: COLORS.text, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 },
  pageSubtitle: { color: COLORS.textDim, fontSize: 13, lineHeight: 19, marginTop: 7 },
  card: { backgroundColor: COLORS.card, borderRadius: 0, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  cardTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700', marginBottom: 14, letterSpacing: 0.2 },
  row: { flexDirection: 'row', gap: 12 },
  field: { flex: 1 },
  label: { color: COLORS.textDim, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: COLORS.inputBg, borderRadius: 0, padding: 12, color: COLORS.text, fontSize: 16, borderWidth: 1, borderColor: COLORS.borderStrong },
  totalRow: { color: COLORS.textDim, fontSize: 14, marginTop: 12 },
  totalNum: { color: COLORS.text, fontWeight: '600' },
  smartShellBtn: { marginTop: 12, backgroundColor: '#1a3a2a', borderWidth: 1, borderColor: COLORS.green, borderRadius: 0, padding: 10, alignItems: 'center' },
  smartShellBtnText: { color: COLORS.green, fontSize: 13, fontWeight: '600' },
  loadedBadge: { marginTop: 10, backgroundColor: COLORS.greenBg, borderRadius: 0, paddingVertical: 4, paddingHorizontal: 10, alignSelf: 'flex-start' },
  loadedBadgeText: { color: COLORS.green, fontSize: 11, fontWeight: '700' },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.inputBg, borderRadius: 0, padding: 12, borderWidth: 1, borderColor: COLORS.borderStrong },
  pickerBtnText: { color: COLORS.text, fontSize: 16, flex: 1 },
  pickerArrow: { color: COLORS.textDim, fontSize: 12 },
  pickerField: { flex: 2, backgroundColor: COLORS.inputBg, borderRadius: 0, padding: 12, borderWidth: 1, borderColor: COLORS.borderStrong },
  pickerText: { color: COLORS.text, fontSize: 14 },
  goodsRow: { flexDirection: 'row', gap: 6, marginBottom: 8, alignItems: 'center' },
  expenseRow: { flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'center' },
  expenseName: { flex: 2 }, expenseDesc: { flex: 2 }, expenseSmall: { flex: 1 },
  priceText: { color: COLORS.textDim, fontSize: 14, paddingVertical: 12, textAlign: 'right' },
  removeBtn: { width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  removeBtnText: { color: COLORS.red, fontSize: 16 },
  addBtn: { marginTop: 8, backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.borderStrong, borderStyle: 'dashed', borderRadius: 0, padding: 12, alignItems: 'center' },
  addBtnText: { color: COLORS.green, fontSize: 13 },
  photoSection: { marginTop: 16, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12 },
  photoBtn: { backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed', borderRadius: 0, padding: 14, alignItems: 'center' },
  photoBtnText: { color: COLORS.green, fontSize: 14 },
  photoPreview: { marginTop: 10 }, photoImage: { width: '100%', height: 200, borderRadius: 0, resizeMode: 'cover' },
  photoRemove: { marginTop: 8, alignItems: 'center' }, photoRemoveText: { color: COLORS.red, fontSize: 13 },
  resultCard: { borderRadius: 0, padding: 16, marginBottom: 16, borderWidth: 1 },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  resultLabel: { color: COLORS.textDim, fontSize: 15 }, resultValue: { color: COLORS.text, fontSize: 20, fontWeight: '700' },
  divider: { height: 1, marginVertical: 8, opacity: 0.3 },
  customHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  customCount: { color: COLORS.green, fontSize: 11, fontWeight: '800', marginBottom: 14 },
  customFieldSpacing: { marginTop: 14 },
  shareBtn: { backgroundColor: COLORS.green, borderRadius: 0, padding: 17, alignItems: 'center' },
  shareBtnPressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  shareBtnSending: { opacity: 0.6 },
  shareBtnText: { color: COLORS.bg, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
  finesList: { marginTop: 16, backgroundColor: COLORS.redBg, borderRadius: 0, padding: 12, borderWidth: 1, borderColor: COLORS.red },
  finesTitle: { color: COLORS.red, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  fineRow: { paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  fineText: { color: COLORS.textDim, fontSize: 12 },
  fineTotal: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.red },
  fineTotalText: { color: COLORS.red, fontSize: 14, fontWeight: '700', textAlign: 'right' },
});
