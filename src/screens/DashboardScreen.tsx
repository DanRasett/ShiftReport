import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getHistory } from '../utils/storage';
import { SavedReport } from '../types';
import { COLORS } from '../theme';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useScreenMotion, useScreenMotionKey } from '../utils/screenMotion';

type Period = '7 дней' | '30 дней' | 'Весь период';

const formatNum = (value: number) => value.toLocaleString('ru-RU');

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')} · ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

function MenuGlyph() {
  return <View style={styles.menuGlyph} accessible={false}><View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} /></View>;
}

function PanelHeader({ eyebrow, title, meta, action }: { eyebrow: string; title: string; meta?: string; action?: React.ReactNode }) {
  return (
    <View style={styles.panelHeader}>
      <View><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={styles.panelTitle}>{title}</Text></View>
      {action || (meta ? <Text style={styles.muted}>{meta}</Text> : null)}
    </View>
  );
}

function EmptyPanel({ children }: { children: string }) { return <Text style={styles.emptyText}>{children}</Text>; }

export default function DashboardScreen({ navigation }: { navigation: any }) {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('7 дней');
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const screenMotionStyle = useScreenMotion();
  const screenMotionKey = useScreenMotionKey();
  const entrance = (delay: number) => FadeInDown.duration(280).delay(delay).reduceMotion(ReduceMotion.System);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    getHistory().then((data) => { if (active) { setReports(data); setLoading(false); } });
    return () => { active = false; };
  }, []));

  const totals = useMemo(() => {
    const cash = reports.reduce((sum, report) => sum + report.factCash, 0);
    const cashless = reports.reduce((sum, report) => sum + report.factCashless, 0);
    const cleaner = reports.reduce((sum, report) => sum + (report.cleanerAmount || 0), 0);
    return { cash, cashless, cleaner, revenue: cash + cashless + cleaner };
  }, [reports]);

  const visibleReports = useMemo(() => {
    if (period === 'Весь период') return reports;
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (period === '7 дней' ? 6 : 29));
    return reports.filter((report) => new Date(report.date) >= from);
  }, [period, reports]);

  const activity = useMemo(() => {
    const grouped = new Map<string, number>();
    visibleReports.forEach((report) => {
      const date = new Date(report.date);
      const key = `${date.getDate()}.${date.getMonth() + 1}`;
      grouped.set(key, (grouped.get(key) || 0) + report.factTotal);
    });
    return Array.from(grouped.entries()).slice(-12);
  }, [visibleReports]);

  const topGoods = useMemo(() => {
    const goods = new Map<string, { quantity: number; total: number }>();
    reports.forEach((report) => report.goodsTaken?.forEach((good) => {
      const current = goods.get(good.name) || { quantity: 0, total: 0 };
      goods.set(good.name, { quantity: current.quantity + (good.quantity || 0), total: current.total + (good.quantity || 0) * (good.price || 0) });
    }));
    return Array.from(goods.entries()).sort(([, first], [, second]) => second.quantity - first.quantity).slice(0, 5);
  }, [reports]);

  const workers = useMemo(() => {
    const shifts = new Map<string, number>();
    reports.forEach((report) => {
      const name = report.workerName?.trim() || 'Без имени';
      shifts.set(name, (shifts.get(name) || 0) + 1);
    });
    return Array.from(shifts.entries()).sort(([, first], [, second]) => second - first);
  }, [reports]);

  if (loading) {
    return <Animated.View key={screenMotionKey} entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={[styles.center, screenMotionStyle]}><ActivityIndicator size="large" color={COLORS.green} /><Text style={styles.loadingText}>ЗАГРУЗКА ДАННЫХ</Text></Animated.View>;
  }

  const chartMax = Math.max(...activity.map(([, value]) => value), 1);
  const recentReports = reports.slice(0, 5);
  const maxWorkerShifts = Math.max(...workers.map(([, count]) => count), 1);

  return (
    <Animated.ScrollView key={screenMotionKey} style={[styles.container, screenMotionStyle]} contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)} style={[styles.topbar, isDesktop && styles.topbarDesktop]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Открыть меню" onPress={() => navigation.openDrawer()} style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}><MenuGlyph /></Pressable>
        <View style={styles.brand}><View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View><View><Text style={styles.brandTitle}>SHIFT REPORT</Text><Text style={styles.brandSubtitle}>РАБОЧАЯ СИСТЕМА</Text></View></View>
        <View style={styles.onlineStatus}><View style={styles.onlineDot} /><Text style={styles.onlineText}>СИСТЕМА РАБОТАЕТ</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Новая смена" onPress={() => navigation.navigate('Смена')} style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}><Text style={styles.primaryActionText}>+ Новая смена</Text></Pressable>
      </Animated.View>

      <Animated.View entering={entrance(40)} style={styles.pageHeading}>
        <View><Text style={styles.eyebrow}>КОНТРОЛЬ СМЕН</Text><Text style={[styles.title, isDesktop && styles.titleDesktop]}>Рабочий обзор</Text><Text style={styles.heroDescription}>Выручка, смены и команда — всё важное на одном экране.</Text></View>
        {isDesktop && <Text style={styles.date}>СЕГОДНЯ</Text>}
      </Animated.View>

      <Animated.View entering={entrance(80)} style={[styles.statsGrid, isDesktop && styles.statsGridDesktop]}>
        <View style={[styles.statCard, styles.mainStat]}><View style={styles.statTop}><Text style={styles.statLabel}>ОБЩАЯ ВЫРУЧКА</Text><Text style={styles.statIndex}>01</Text></View><Text style={styles.statValueLarge}>{formatNum(totals.revenue)} <Text style={styles.currency}>₽</Text></Text><Text style={styles.statMeta}>{reports.length} закрытых смен</Text></View>
        <View style={styles.statCard}><View style={styles.statTop}><Text style={styles.statLabel}>НАЛИЧНЫЕ</Text><Text style={styles.statIndex}>02</Text></View><Text style={styles.statValue}>{formatNum(totals.cash)} <Text style={styles.currencySmall}>₽</Text></Text><Text style={styles.statMeta}>{totals.revenue ? Math.round((totals.cash / totals.revenue) * 100) : 0}% от выручки</Text></View>
        <View style={styles.statCard}><View style={styles.statTop}><Text style={styles.statLabel}>БЕЗНАЛИЧНЫЕ</Text><Text style={styles.statIndex}>03</Text></View><Text style={styles.statValue}>{formatNum(totals.cashless)} <Text style={styles.currencySmall}>₽</Text></Text><Text style={styles.statMeta}>{totals.revenue ? Math.round((totals.cashless / totals.revenue) * 100) : 0}% от выручки</Text></View>
        <View style={styles.statCardLast}><View style={styles.statTop}><Text style={styles.statLabel}>УБОРКА</Text><Text style={styles.statIndex}>04</Text></View><Text style={styles.statValue}>{formatNum(totals.cleaner)} <Text style={styles.currencySmall}>₽</Text></Text><Text style={styles.statMeta}>за весь период</Text></View>
      </Animated.View>

      <View style={[styles.dashboardGrid, isDesktop && styles.dashboardGridDesktop]}>
        <Animated.View entering={entrance(130)} style={[styles.panel, isDesktop && styles.panelWide]}>
          <PanelHeader eyebrow="АКТИВНОСТЬ" title="Динамика выручки" action={<View style={styles.segmented}>{(['7 дней', '30 дней', 'Весь период'] as Period[]).map((item) => <Pressable key={item} onPress={() => setPeriod(item)} style={[styles.segment, period === item && styles.segmentActive]}><Text style={[styles.segmentText, period === item && styles.segmentTextActive]}>{item}</Text></Pressable>)}</View>} />
          <View style={styles.chartSummary}><Text style={styles.chartTotal}>{formatNum(visibleReports.reduce((sum, report) => sum + report.factTotal, 0))} ₽</Text><View style={styles.chartLegend}><View style={styles.legendDot} /><Text style={styles.chartLegendText}>выручка</Text></View></View>
          {activity.length > 0 ? <View style={styles.chartArea}>{activity.map(([label, value]) => <View key={label} style={styles.chartBarSlot}><View style={[styles.chartBar, { height: `${Math.max((value / chartMax) * 100, 4)}%` }]} /><Text style={styles.chartLabel}>{label}</Text></View>)}</View> : <EmptyPanel>Данные появятся после первой закрытой смены</EmptyPanel>}
        </Animated.View>

        <Animated.View entering={entrance(170)} style={[styles.panel, isDesktop && styles.panelNarrow]}>
          <PanelHeader eyebrow="ПОСЛЕДНИЕ" title="Закрытые смены" action={<Pressable onPress={() => navigation.navigate('История')} style={styles.textAction}><Text style={styles.textActionLabel}>Все смены  →</Text></Pressable>} />
          <View style={styles.shiftList}>{recentReports.length > 0 ? recentReports.map((report) => {
            const name = report.workerName?.trim() || 'Без имени';
            const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
            return <Pressable key={report.id} onPress={() => navigation.navigate('История')} style={({ pressed }) => [styles.shiftRow, pressed && styles.rowPressed]}><Text style={styles.shiftAvatar}>{initials}</Text><View style={styles.shiftPerson}><Text style={styles.shiftName} numberOfLines={1}>{name}</Text><Text style={styles.shiftTime}>{formatDate(report.date)}</Text></View><View style={styles.shiftAmount}><Text style={styles.shiftAmountText}>{formatNum(report.factTotal)} ₽</Text><Text style={[styles.shiftState, report.difference < 0 ? styles.negative : styles.positive]}>{report.difference === 0 ? 'Точно' : `${report.difference > 0 ? '+' : '−'} ${formatNum(Math.abs(report.difference))} ₽`}</Text></View><Text style={styles.rowArrow}>→</Text></Pressable>;
          }) : <EmptyPanel>Закрытых смен пока нет</EmptyPanel>}</View>
        </Animated.View>

        <Animated.View entering={entrance(210)} style={[styles.panel, isDesktop && styles.panelWide]}>
          <PanelHeader eyebrow="ТОВАРЫ" title="Лидеры продаж" action={<Pressable onPress={() => navigation.navigate('Товар')} style={styles.textAction}><Text style={styles.textActionLabel}>Инвентаризация  →</Text></Pressable>} />
          {topGoods.length > 0 ? <><View style={styles.productHead}><Text style={styles.productHeadName}>ТОВАР</Text><Text style={styles.productHeadValue}>ПРОДАНО</Text><Text style={styles.productHeadValue}>СУММА</Text></View>{topGoods.map(([name, item], index) => <View style={styles.productRow} key={name}><Text style={styles.rank}>{String(index + 1).padStart(2, '0')}</Text><Text style={styles.productName} numberOfLines={1}>{name}</Text><Text style={styles.productValue}>{item.quantity} шт</Text><Text style={styles.productValue}>{formatNum(item.total)} ₽</Text></View>)}</> : <EmptyPanel>Товары пока не списывались</EmptyPanel>}
        </Animated.View>

        <Animated.View entering={entrance(250)} style={[styles.panel, isDesktop && styles.panelNarrow]}>
          <PanelHeader eyebrow="КОМАНДА" title="Смены сотрудников" meta={`${workers.length} чел.`} />
          {workers.length > 0 ? workers.slice(0, 6).map(([name, count], index) => <View style={styles.teamRow} key={name}><Text style={styles.rank}>{String(index + 1).padStart(2, '0')}</Text><Text style={styles.teamName} numberOfLines={1}>{name}</Text><View style={styles.bar}><View style={[styles.barFill, { width: `${(count / maxWorkerShifts) * 100}%` }]} /></View><Text style={styles.teamCount}>{count} смен</Text></View>) : <EmptyPanel>Смены ещё не закрыты</EmptyPanel>}
        </Animated.View>
      </View>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { width: '100%', maxWidth: 1600, alignSelf: 'center', paddingHorizontal: 14, paddingBottom: 42 },
  contentDesktop: { paddingHorizontal: 44, paddingBottom: 64 },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 14, color: COLORS.textDim, fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  topbar: { minHeight: 66, borderBottomWidth: 1, borderBottomColor: COLORS.border, flexDirection: 'row', alignItems: 'center' },
  topbarDesktop: { minHeight: 82 },
  menuButton: { width: 42, height: 42, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  menuGlyph: { width: 17, height: 14, justifyContent: 'space-between' },
  menuLine: { height: 1, width: 17, backgroundColor: COLORS.green },
  brand: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  brandMark: { width: 30, height: 30, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  brandMarkText: { color: COLORS.bg, fontSize: 20, fontWeight: '800' },
  brandTitle: { color: COLORS.text, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  brandSubtitle: { color: COLORS.textDim, fontSize: 9, letterSpacing: 1, marginTop: 3 },
  onlineStatus: { flexDirection: 'row', alignItems: 'center', marginLeft: 8, marginRight: 18 },
  onlineDot: { width: 6, height: 6, backgroundColor: COLORS.green, marginRight: 6 },
  onlineText: { color: COLORS.textDim, fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  primaryAction: { minHeight: 40, backgroundColor: COLORS.green, justifyContent: 'center', paddingHorizontal: 16 },
  primaryActionText: { color: COLORS.bg, fontSize: 12, fontWeight: '800' },
  pageHeading: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 42, paddingBottom: 32 },
  eyebrow: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: COLORS.text, fontSize: 38, fontWeight: '600', letterSpacing: -1, lineHeight: 42, marginTop: 7 },
  titleDesktop: { fontSize: 52, lineHeight: 54 },
  heroDescription: { color: COLORS.textDim, fontSize: 14, marginTop: 13 },
  date: { color: COLORS.textDim, fontSize: 10, fontWeight: '700', letterSpacing: 1.3 },
  statsGrid: { borderWidth: 1, borderColor: COLORS.border },
  statsGridDesktop: { flexDirection: 'row' },
  statCard: { minHeight: 142, backgroundColor: COLORS.card, padding: 22, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  statCardLast: { minHeight: 142, backgroundColor: COLORS.card, padding: 22 },
  mainStat: { backgroundColor: '#121611' },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statLabel: { color: COLORS.textDim, fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  statIndex: { color: COLORS.borderStrong, fontSize: 18, fontWeight: '800' },
  statValueLarge: { color: COLORS.text, fontSize: 42, fontWeight: '600', letterSpacing: -1, marginTop: 24 },
  statValue: { color: COLORS.text, fontSize: 27, fontWeight: '600', letterSpacing: -0.5, marginTop: 26 },
  currency: { color: COLORS.green, fontSize: 21, fontWeight: '700' },
  currencySmall: { color: COLORS.green, fontSize: 13, fontWeight: '700' },
  statMeta: { color: COLORS.textDim, fontSize: 10, marginTop: 12 },
  dashboardGrid: { marginTop: 16 },
  dashboardGridDesktop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 },
  panel: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, padding: 22, marginBottom: 16 },
  panelWide: { width: '58.8%', marginBottom: 0 },
  panelNarrow: { width: '39.7%', marginBottom: 0 },
  panelHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  panelTitle: { color: COLORS.text, fontSize: 19, fontWeight: '600', letterSpacing: -0.3, marginTop: 6 },
  muted: { color: COLORS.textDim, fontSize: 9, fontWeight: '700', letterSpacing: 1, marginTop: 4 },
  segmented: { flexDirection: 'row', padding: 3, backgroundColor: COLORS.bg },
  segment: { paddingVertical: 7, paddingHorizontal: 8 },
  segmentActive: { backgroundColor: '#242a20' },
  segmentText: { color: COLORS.textDim, fontSize: 9, fontWeight: '700' },
  segmentTextActive: { color: COLORS.green },
  chartSummary: { flexDirection: 'row', alignItems: 'baseline', gap: 16, marginTop: 26 },
  chartTotal: { color: COLORS.text, fontSize: 29, fontWeight: '600', letterSpacing: -0.5 },
  chartLegend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chartLegendText: { color: COLORS.textDim, fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  legendDot: { width: 6, height: 6, backgroundColor: COLORS.green, marginRight: 5 },
  chartArea: { height: 190, flexDirection: 'row', alignItems: 'flex-end', gap: 5, marginTop: 18, paddingTop: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  chartBarSlot: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  chartBar: { width: '72%', minHeight: 5, backgroundColor: '#435331' },
  chartLabel: { color: COLORS.textDim, fontSize: 8, marginTop: 9, height: 15 },
  textAction: { paddingVertical: 4 },
  textActionLabel: { color: COLORS.green, fontSize: 10, fontWeight: '700' },
  shiftList: { marginTop: 15 },
  shiftRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  rowPressed: { opacity: 0.65 },
  shiftAvatar: { width: 35, height: 35, backgroundColor: '#222722', color: '#9aa098', fontSize: 10, fontWeight: '800', textAlign: 'center', textAlignVertical: 'center' },
  shiftPerson: { flex: 1, minWidth: 0 },
  shiftName: { color: COLORS.text, fontSize: 11, fontWeight: '600' },
  shiftTime: { color: COLORS.textDim, fontSize: 9, marginTop: 5 },
  shiftAmount: { alignItems: 'flex-end' },
  shiftAmountText: { color: COLORS.text, fontSize: 11, fontWeight: '600' },
  shiftState: { fontSize: 9, marginTop: 5 },
  positive: { color: COLORS.green },
  negative: { color: COLORS.red },
  rowArrow: { color: COLORS.textDim, fontSize: 16, marginLeft: 4 },
  productHead: { flexDirection: 'row', alignItems: 'center', marginTop: 17, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  productHeadName: { flex: 1, color: COLORS.textDim, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  productHeadValue: { width: 72, color: COLORS.textDim, fontSize: 8, fontWeight: '800', letterSpacing: 1, textAlign: 'right' },
  productRow: { minHeight: 51, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rank: { width: 30, color: COLORS.green, fontSize: 9, fontWeight: '800' },
  productName: { flex: 1, color: COLORS.text, fontSize: 11, paddingRight: 10 },
  productValue: { width: 72, color: COLORS.textDim, fontSize: 10, textAlign: 'right' },
  teamRow: { minHeight: 51, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  teamName: { color: COLORS.text, fontSize: 10, width: 110 },
  bar: { flex: 1, height: 3, backgroundColor: '#242824' },
  barFill: { height: '100%', backgroundColor: COLORS.green },
  teamCount: { color: COLORS.textDim, fontSize: 9, width: 48, textAlign: 'right' },
  emptyText: { color: COLORS.textDim, fontSize: 13, lineHeight: 20, paddingVertical: 24 },
  pressed: { opacity: 0.65 },
});
