import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { GoodItem, GoodDifference } from '../types';
import { getGoodsData, GoodData } from '../utils/smartshell';
import { saveGoodsDraft, getGoodsDraft, getLatestInventoryCheck, saveInventoryCheck } from '../utils/storage';
import { useAuth } from '../utils/AuthContext';
import { COLORS } from '../theme';
import Animated from 'react-native-reanimated';
import { screenEntrance, useScreenMotion, useScreenMotionKey } from '../utils/screenMotion';
import DesignHeader from '../components/DesignHeader';

export default function GoodsScreen() {
  const screenMotionStyle = useScreenMotion();
  const screenMotionKey = useScreenMotionKey();
  const { isLoggedIn } = useAuth();
  const [goods, setGoods] = useState<GoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [differences, setDifferences] = useState<GoodDifference[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (isLoggedIn) {
        setLoading(true);
        fetchGoods().finally(() => setLoading(false));
      }
    }, [isLoggedIn])
  );

  const fetchGoods = async () => {
    try {
      const data = await getGoodsData();
      const saved = await getLatestInventoryCheck();
      const draft = saved || await getGoodsDraft();
      const items = data.map((d: GoodData) => {
        const sv = draft?.find((s: any) => s.id === String(d.id));
        return { id: String(d.id), name: d.name, shellQuantity: d.quantity, factQuantity: sv?.factQuantity || '' };
      });
      setGoods(items);
      setLoaded(true);
      setDifferences([]);
    } catch (e) {}
  };

  useEffect(() => { if (goods.length > 0) saveGoodsDraft(goods); }, [goods]);

  const updateFact = (id: string, v: string) => setGoods(prev => prev.map(g => g.id === id ? { ...g, factQuantity: v } : g));

  const calcDiff = async () => {
    const diff: GoodDifference[] = [];
    goods.forEach(g => { const f = parseInt(g.factQuantity) || 0; const d = f - g.shellQuantity; if (d !== 0) diff.push({ name: g.name, difference: d }); });
    setDifferences(diff);
    await saveInventoryCheck(goods);
  };

  if (loading) {
    return (
      <Animated.View key={screenMotionKey} entering={screenEntrance(0)} style={[styles.center, screenMotionStyle]}>
        <ActivityIndicator size="large" color={COLORS.green} />
        <Text style={styles.loadingText}>Загрузка товаров...</Text>
      </Animated.View>
    );
  }

  const totalDifference = goods.reduce((sum, item) => sum + ((parseInt(item.factQuantity) || 0) - item.shellQuantity), 0);

  return (
    <Animated.ScrollView key={screenMotionKey} style={[styles.container, screenMotionStyle]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Animated.View entering={screenEntrance(0)}>
        <DesignHeader eyebrow="СКЛАД" title="Инвентаризация" subtitle="Фактические остатки и расхождения по товарам." action={<TouchableOpacity style={styles.loadBtn} onPress={fetchGoods} disabled={loading}><Text style={styles.loadBtnText}>{loaded ? 'Обновить остатки' : 'Загрузить остатки'}</Text></TouchableOpacity>} />
      </Animated.View>
      {loaded && goods.length > 0 && (
        <Animated.View entering={screenEntrance(70)} style={styles.tablePanel}>
          <View style={styles.tableHeader}><Text style={[styles.thText, styles.thName]}>Товар</Text><Text style={[styles.thText, styles.thShell]}>Shell</Text><Text style={[styles.thText, styles.thFact]}>Факт</Text></View>
          {goods.map(item => (
            <View key={item.id} style={styles.tableRow}>
              <Text style={[styles.tdText, styles.tdName]} numberOfLines={2}>{item.name}</Text>
              <Text style={[styles.tdText, styles.tdShell]}>{item.shellQuantity}</Text>
              <TextInput style={styles.tdInput} keyboardType="numeric" placeholder="0" placeholderTextColor={COLORS.textDim} value={item.factQuantity} onChangeText={v => updateFact(item.id, v)} />
            </View>
          ))}
          <View style={styles.inventoryFooter}><Text style={styles.footerMeta}>Проверено {goods.length} товаров</Text><Text style={[styles.footerDifference, totalDifference === 0 ? styles.goodText : styles.badText]}>Расхождение: {totalDifference === 0 ? 'точно' : `${totalDifference > 0 ? '+' : ''}${totalDifference} шт`}</Text><TouchableOpacity style={styles.checkBtn} onPress={calcDiff}><Text style={styles.checkBtnText}>Проверить</Text></TouchableOpacity></View>
        </Animated.View>
      )}
      {differences.length > 0 && (
        <Animated.View entering={screenEntrance(120)} style={styles.diffCard}>
          <Text style={styles.diffTitle}>Различие по товарам</Text><View style={styles.diffDivider} />
          {differences.map((d, i) => (
            <View key={i} style={styles.diffRow}><Text style={styles.diffName}>{d.name}</Text><Text style={[styles.diffValue, { color: d.difference > 0 ? COLORS.green : COLORS.red }]}>{d.difference > 0 ? '+' : ''}{d.difference}</Text></View>
          ))}
        </Animated.View>
      )}
      {loaded && goods.length === 0 && !loading && (
        <Animated.View entering={screenEntrance(100)} style={styles.emptyCard}><Text style={styles.emptyText}>Нет данных о товарах</Text><Text style={styles.emptySubText}>Возможно, смена не начата или нет продаж</Text></Animated.View>
      )}
      <View style={{ height: 40 }} />
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: COLORS.textDim, fontSize: 14, marginTop: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  loadBtn: { backgroundColor: COLORS.green, borderRadius: 0, minHeight: 40, justifyContent: 'center', paddingHorizontal: 16 },
  loadBtnText: { color: COLORS.bg, fontSize: 13, fontWeight: '800' },
  tablePanel: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, paddingTop: 4 },
  tableHeader: { flexDirection: 'row', backgroundColor: COLORS.cardElevated, paddingHorizontal: 18, paddingVertical: 13, marginBottom: 2, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  thText: { color: COLORS.textDim, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  thName: { flex: 3 }, thShell: { flex: 1, textAlign: 'center' }, thFact: { flex: 1, textAlign: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, paddingHorizontal: 18, minHeight: 58, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tdText: { color: COLORS.text, fontSize: 14 }, tdName: { flex: 3 }, tdShell: { flex: 1, textAlign: 'center' },
  tdInput: { flex: 1, backgroundColor: COLORS.inputBg, borderRadius: 0, padding: 8, color: COLORS.text, fontSize: 14, textAlign: 'center', borderWidth: 1, borderColor: COLORS.border },
  checkBtn: { backgroundColor: COLORS.green, borderRadius: 0, minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, marginLeft: 'auto' },
  checkBtnText: { color: COLORS.bg, fontSize: 12, fontWeight: '800' },
  inventoryFooter: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 16 },
  footerMeta: { color: COLORS.textDim, fontSize: 11 },
  footerDifference: { marginLeft: 'auto', fontSize: 11, fontWeight: '700' },
  goodText: { color: COLORS.green },
  badText: { color: COLORS.red },
  diffCard: { backgroundColor: COLORS.card, borderRadius: 0, padding: 16, marginTop: 16, borderWidth: 1, borderColor: COLORS.border },
  diffTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700', marginBottom: 8 },
  diffDivider: { height: 1, backgroundColor: COLORS.border, marginBottom: 12 },
  diffRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  diffName: { color: COLORS.text, fontSize: 14, flex: 2 },
  diffValue: { fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'right' },
  emptyCard: { backgroundColor: COLORS.card, borderRadius: 0, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyText: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  emptySubText: { color: COLORS.textDim, fontSize: 13, marginTop: 6, textAlign: 'center' },
});
