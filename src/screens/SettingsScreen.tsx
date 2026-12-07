import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { COLORS } from '../theme';
import Animated from 'react-native-reanimated';
import { screenEntrance, useScreenMotion, useScreenMotionKey } from '../utils/screenMotion';
import {
  CustomShiftItem, ShiftSettings, defaultSettings, getCustomShiftItems,
  getSettings, saveCustomShiftItems, saveSettings, CustomShiftTool,
} from '../utils/settings';
import DesignHeader from '../components/DesignHeader';

const visibilityItems: { key: keyof ShiftSettings; label: string }[] = [
  { key: 'showWorker', label: 'Сотрудник' },
  { key: 'showDash', label: 'Дэш / терминал' },
  { key: 'showFact', label: 'Фактическая касса' },
  { key: 'showGoodsTaken', label: 'Товары под зарплату' },
  { key: 'showCashTaken', label: 'Деньги из кассы' },
  { key: 'showFine', label: 'Штраф' },
  { key: 'showOtherExpenses', label: 'Прочие расходы' },
  { key: 'showPhoto', label: 'Фото чека' },
  { key: 'showCleaner', label: 'Уборщица' },
];

export default function SettingsScreen() {
  const screenMotionStyle = useScreenMotion();
  const screenMotionKey = useScreenMotionKey();
  const [settings, setSettings] = useState<ShiftSettings>(defaultSettings);
  const [customItems, setCustomItems] = useState<CustomShiftItem[]>([]);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [selectedTools, setSelectedTools] = useState<CustomShiftTool[]>(['input']);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([getSettings(), getCustomShiftItems()])
      .then(([savedSettings, savedItems]) => {
        setSettings(savedSettings);
        setCustomItems(savedItems);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (key: keyof ShiftSettings) => {
    const updated = { ...settings, [key]: !settings[key] };
    setSettings(updated);
    setSaving(true);
    await saveSettings(updated);
    setSaving(false);
  };

  const addCustomItem = async () => {
    const label = newItemLabel.trim();
    if (!label) {
      Alert.alert('Введите название', 'Например: Комментарий администратора');
      return;
    }
    if (customItems.some(item => item.label.toLowerCase() === label.toLowerCase())) {
      Alert.alert('Такой пункт уже есть');
      return;
    }
    if (selectedTools.length === 0) {
      Alert.alert('Выберите инструмент', 'У нового пункта должен быть хотя бы один инструмент.');
      return;
    }
    const updated = [...customItems, { id: `${Date.now()}`, label, tools: selectedTools }];
    setCustomItems(updated);
    setNewItemLabel('');
    setSelectedTools(['input']);
    await saveCustomShiftItems(updated);
  };

  const toggleTool = (tool: CustomShiftTool) => {
    setSelectedTools((current) => current.includes(tool) ? current.filter((item) => item !== tool) : [...current, tool]);
  };

  const removeCustomItem = async (id: string) => {
    const updated = customItems.filter(item => item.id !== id);
    setCustomItems(updated);
    await saveCustomShiftItems(updated);
  };

  if (loading) {
    return (
      <Animated.View key={screenMotionKey} entering={screenEntrance(0)} style={[styles.loading, screenMotionStyle]}>
        <ActivityIndicator size="large" color={COLORS.green} />
        <Text style={styles.loadingText}>Загружаем настройки</Text>
      </Animated.View>
    );
  }

  return (
    <Animated.ScrollView key={screenMotionKey} style={[styles.container, screenMotionStyle]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Animated.View entering={screenEntrance(0)}><DesignHeader eyebrow="КОНФИГУРАЦИЯ" title="Настройки смены" subtitle="Настройте состав формы под рабочий процесс команды." /></Animated.View>

      {saving && <Text style={styles.savingText}>Изменения сохраняются</Text>}

      <Animated.View entering={screenEntrance(70)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIndex}>01</Text>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Стандартные блоки</Text>
            <Text style={styles.sectionDescription}>Показывать в форме сдачи смены</Text>
          </View>
        </View>
        {visibilityItems.map((item, index) => (
          <View key={item.key} style={[styles.row, index === visibilityItems.length - 1 && styles.rowLast]}>
            <Text style={styles.label}>{item.label}</Text>
            <Switch
              value={settings[item.key]}
              onValueChange={() => toggle(item.key)}
              trackColor={{ false: COLORS.border, true: COLORS.greenStrong }}
              thumbColor={settings[item.key] ? COLORS.text : COLORS.textDim}
            />
          </View>
        ))}
      </Animated.View>

      <Animated.View entering={screenEntrance(140)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIndex}>02</Text>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Свои пункты</Text>
            <Text style={styles.sectionDescription}>Текстовые поля для дополнительной информации</Text>
          </View>
        </View>

        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            value={newItemLabel}
            onChangeText={setNewItemLabel}
            onSubmitEditing={addCustomItem}
            placeholder="Название нового пункта"
            placeholderTextColor={COLORS.textDim}
            returnKeyType="done"
          />
          <TouchableOpacity style={styles.addButton} onPress={addCustomItem}>
            <Text style={styles.addButtonText}>Добавить</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.toolPicker}>
          <Text style={styles.toolPickerLabel}>ИНСТРУМЕНТЫ НОВОГО ПУНКТА</Text>
          {([
            ['employee', 'Выбор сотрудника', 'Список из команды'],
            ['product', 'Выбор товара', 'Список из инвентаризации'],
            ['input', 'Поле для ввода', 'Текст или числовое значение'],
          ] as [CustomShiftTool, string, string][]).map(([tool, title, description]) => (
            <TouchableOpacity key={tool} style={[styles.toolOption, selectedTools.includes(tool) && styles.toolOptionSelected]} onPress={() => toggleTool(tool)}>
              <View style={styles.toolIcon}><Text style={styles.toolIconText}>{tool === 'employee' ? 'С' : tool === 'product' ? 'Т' : 'Aa'}</Text></View>
              <View style={styles.toolCopy}><Text style={styles.toolTitle}>{title}</Text><Text style={styles.toolDescription}>{description}</Text></View>
              <Text style={[styles.toolMark, selectedTools.includes(tool) && styles.toolMarkSelected]}>{selectedTools.includes(tool) ? '✓' : '+'}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {customItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Пунктов пока нет</Text>
            <Text style={styles.emptyText}>Добавленные поля появятся в форме «Сдача смены».</Text>
          </View>
        ) : (
          customItems.map((item, index) => (
            <View key={item.id} style={[styles.customRow, index === customItems.length - 1 && styles.rowLast]}>
              <View style={styles.customNumber}><Text style={styles.customNumberText}>{String(index + 1).padStart(2, '0')}</Text></View>
              <View style={styles.customCopy}><Text style={styles.customLabel}>{item.label}</Text><View style={styles.tagRow}>{(item.tools?.length ? item.tools : ['input']).map((tool) => <Text key={tool} style={styles.toolTag}>{tool === 'employee' ? 'Сотрудник' : tool === 'product' ? 'Товар' : 'Поле ввода'}</Text>)}</View></View>
              <TouchableOpacity style={styles.removeButton} onPress={() => removeCustomItem(item.id)}>
                <Text style={styles.removeButtonText}>Удалить</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Animated.View>

      <Animated.View entering={screenEntrance(210)}>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={() => Alert.alert('Сбросить настройки?', 'Все стандартные блоки снова будут включены.', [
            { text: 'Отмена', style: 'cancel' },
            {
              text: 'Сбросить',
              style: 'destructive',
              onPress: async () => {
                setSettings(defaultSettings);
                await saveSettings(defaultSettings);
              },
            },
          ])}
        >
          <Text style={styles.resetButtonText}>Сбросить стандартные настройки</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 48 },
  loading: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: COLORS.textDim, fontSize: 13, marginTop: 12 },
  hero: { paddingVertical: 18, marginBottom: 20 },
  eyebrow: { color: COLORS.green, fontSize: 11, fontWeight: '800', letterSpacing: 2.2, marginBottom: 10 },
  title: { color: COLORS.text, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 },
  subtitle: { color: COLORS.textDim, fontSize: 14, lineHeight: 21, maxWidth: 440, marginTop: 8 },
  savingText: { color: COLORS.green, fontSize: 12, marginBottom: 12 },
  section: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', padding: 18, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  sectionIndex: { color: COLORS.green, fontSize: 11, fontWeight: '800', marginRight: 14, paddingTop: 3 },
  sectionHeading: { flex: 1 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontWeight: '700' },
  sectionDescription: { color: COLORS.textDim, fontSize: 12, lineHeight: 18, marginTop: 3 },
  row: { minHeight: 58, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowLast: { borderBottomWidth: 0 },
  label: { color: COLORS.text, fontSize: 14, flex: 1 },
  addRow: { flexDirection: 'row', gap: 8, padding: 18, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  input: { flex: 1, minHeight: 46, backgroundColor: COLORS.inputBg, borderWidth: 1, borderColor: COLORS.borderStrong, color: COLORS.text, paddingHorizontal: 14, fontSize: 14 },
  addButton: { minHeight: 46, justifyContent: 'center', backgroundColor: COLORS.green, paddingHorizontal: 18 },
  addButtonText: { color: COLORS.bg, fontSize: 13, fontWeight: '800' },
  toolPicker: { padding: 18, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  toolPickerLabel: { color: COLORS.textDim, fontSize: 8, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },
  toolOption: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.inputBg, padding: 10, marginTop: 7 },
  toolOptionSelected: { borderColor: '#465b2d', backgroundColor: '#151b12' },
  toolIcon: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#202520' },
  toolIconText: { color: COLORS.textDim, fontSize: 10, fontWeight: '900' },
  toolCopy: { flex: 1, marginLeft: 10 },
  toolTitle: { color: COLORS.text, fontSize: 11, fontWeight: '600' },
  toolDescription: { color: COLORS.textDim, fontSize: 9, marginTop: 3 },
  toolMark: { color: COLORS.textDim, fontSize: 16, paddingHorizontal: 5 },
  toolMarkSelected: { color: COLORS.green },
  emptyState: { padding: 24 },
  emptyTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  emptyText: { color: COLORS.textDim, fontSize: 12, lineHeight: 18, marginTop: 5 },
  customRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  customNumber: { width: 30 },
  customNumberText: { color: COLORS.green, fontSize: 11, fontWeight: '800' },
  customCopy: { flex: 1 },
  customLabel: { color: COLORS.text, fontSize: 14 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 7 },
  toolTag: { borderWidth: 1, borderColor: '#2c322a', backgroundColor: '#171b16', color: COLORS.textDim, paddingHorizontal: 7, paddingVertical: 4, fontSize: 8, fontWeight: '700' },
  removeButton: { paddingVertical: 8, paddingLeft: 16 },
  removeButtonText: { color: COLORS.red, fontSize: 12, fontWeight: '700' },
  resetButton: { borderWidth: 1, borderColor: COLORS.border, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  resetButtonText: { color: COLORS.textDim, fontSize: 13, fontWeight: '600' },
});
