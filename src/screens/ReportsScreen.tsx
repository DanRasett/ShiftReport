import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Animated from 'react-native-reanimated';
import { getHistory } from '../utils/storage';
import { exportHistoryToExcel } from '../utils/export';
import { SavedReport } from '../types';
import { COLORS } from '../theme';
import DesignHeader from '../components/DesignHeader';
import { screenEntrance, useScreenMotion, useScreenMotionKey } from '../utils/screenMotion';

const formatNum = (value: number) => value.toLocaleString('ru-RU');

export default function ReportsScreen() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'30 дней' | 'Весь период'>('30 дней');
  const motionStyle = useScreenMotion();
  const motionKey = useScreenMotionKey();

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    getHistory().then((data) => { if (active) { setReports(data); setLoading(false); } });
    return () => { active = false; };
  }, []));

  const visibleReports = useMemo(() => {
    if (period === 'Весь период') return reports;
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - 29);
    return reports.filter((report) => new Date(report.date) >= from);
  }, [period, reports]);

  const metrics = useMemo(() => {
    const revenue = visibleReports.reduce((sum, report) => sum + report.factTotal, 0);
    const cash = visibleReports.reduce((sum, report) => sum + report.factCash, 0);
    const cashless = visibleReports.reduce((sum, report) => sum + report.factCashless, 0);
    const difference = visibleReports.reduce((sum, report) => sum + report.difference, 0);
    return { revenue, cash, cashless, difference, average: visibleReports.length ? revenue / visibleReports.length : 0 };
  }, [visibleReports]);

  const bars = useMemo(() => {
    const grouped = new Map<string, number>();
    visibleReports.forEach((report) => {
      const date = new Date(report.date);
      const key = `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`;
      grouped.set(key, (grouped.get(key) || 0) + report.factTotal);
    });
    return Array.from(grouped.entries()).slice(-12);
  }, [visibleReports]);

  const maxBar = Math.max(...bars.map(([, value]) => value), 1);
  const cashShare = metrics.revenue ? Math.round((metrics.cash / metrics.revenue) * 100) : 0;
  const cashlessShare = metrics.revenue ? 100 - cashShare : 0;

  if (loading) {
    return <Animated.View key={motionKey} style={[styles.center, motionStyle]}><ActivityIndicator size="large" color={COLORS.green} /></Animated.View>;
  }

  return (
    <Animated.ScrollView key={motionKey} style={[styles.container, motionStyle]} contentContainerStyle={styles.content}>
      <Animated.View entering={screenEntrance(0)}>
        <DesignHeader eyebrow="АНАЛИТИКА" title="Отчёты" subtitle="Сводные показатели бизнеса за выбранный период." action={<TouchableOpacity style={styles.exportButton} onPress={() => exportHistoryToExcel(reports)}><Text style={styles.exportButtonText}>Выгрузить Excel</Text></TouchableOpacity>} />
      </Animated.View>
      <View style={styles.filterBar}>
        <View><Text style={styles.filterLabel}>ПЕРИОД</Text><Text style={styles.filterValue}>{period === '30 дней' ? 'Последние 30 дней' : 'Весь период'}</Text></View>
        <View style={styles.segmented}><TouchableOpacity style={[styles.segment, period === '30 дней' && styles.segmentActive]} onPress={() => setPeriod('30 дней')}><Text style={[styles.segmentText, period === '30 дней' && styles.segmentTextActive]}>30 дней</Text></TouchableOpacity><TouchableOpacity style={[styles.segment, period === 'Весь период' && styles.segmentActive]} onPress={() => setPeriod('Весь период')}><Text style={[styles.segmentText, period === 'Весь период' && styles.segmentTextActive]}>Весь период</Text></TouchableOpacity></View>
      </View>
      <View style={styles.metrics}>
        <Metric label="ВЫРУЧКА" value={`${formatNum(metrics.revenue)} ₽`} meta={`${visibleReports.length} смен`} />
        <Metric label="СРЕДНИЙ ЧЕК" value={`${formatNum(Math.round(metrics.average))} ₽`} meta="на закрытую смену" />
        <Metric label="СМЕН ЗАКРЫТО" value={String(visibleReports.length)} meta={`${visibleReports.filter((report) => report.difference < 0).length} с недостачей`} />
        <Metric label="РАСХОЖДЕНИЯ" value={`${metrics.difference > 0 ? '+' : ''}${formatNum(metrics.difference)} ₽`} meta={metrics.revenue ? `${Math.abs((metrics.difference / metrics.revenue) * 100).toFixed(2)}% выручки` : '0% выручки'} negative={metrics.difference < 0} />
      </View>
      <View style={styles.grid}>
        <View style={[styles.panel, styles.chartPanel]}>
          <View style={styles.panelHeader}><View><Text style={styles.eyebrow}>ДИНАМИКА</Text><Text style={styles.panelTitle}>Выручка по дням</Text></View><Text style={styles.muted}>{visibleReports.length} ДНЕЙ</Text></View>
          {bars.length ? <View style={styles.bars}>{bars.map(([label, value]) => <View key={label} style={styles.barSlot}><View style={[styles.bar, { height: `${Math.max((value / maxBar) * 100, 4)}%` }]} /><Text style={styles.barLabel}>{label}</Text></View>)}</View> : <Text style={styles.emptyText}>Данные появятся после первой закрытой смены</Text>}
        </View>
        <View style={[styles.panel, styles.paymentPanel]}>
          <View style={styles.panelHeader}><View><Text style={styles.eyebrow}>СТРУКТУРА</Text><Text style={styles.panelTitle}>Тип оплаты</Text></View></View>
          <View style={styles.donut}><View style={styles.donutHole}><Text style={styles.donutValue}>{formatNum(metrics.revenue)} ₽</Text><Text style={styles.donutLabel}>ВСЕГО</Text></View></View>
          <View style={styles.legendRow}><View style={styles.legendDot} /><Text style={styles.legendText}>Наличные</Text><Text style={styles.legendValue}>{cashShare}%</Text></View>
          <View style={styles.legendRow}><View style={[styles.legendDot, styles.legendDotMuted]} /><Text style={styles.legendText}>Безналичные</Text><Text style={styles.legendValue}>{cashlessShare}%</Text></View>
        </View>
      </View>
    </Animated.ScrollView>
  );
}

function Metric({ label, value, meta, negative = false }: { label: string; value: string; meta: string; negative?: boolean }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={[styles.metricValue, negative && styles.negative]}>{value}</Text><Text style={styles.metricMeta}>{meta}</Text></View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingHorizontal: 20, paddingBottom: 48 },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  eyebrow: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  exportButton: { minHeight: 40, backgroundColor: COLORS.green, justifyContent: 'center', paddingHorizontal: 16 },
  exportButtonText: { color: COLORS.bg, fontSize: 12, fontWeight: '800' },
  filterBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, marginBottom: 14 },
  filterLabel: { color: COLORS.textDim, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  filterValue: { color: COLORS.text, fontSize: 12, fontWeight: '600', marginTop: 6 },
  segmented: { flexDirection: 'row', padding: 3, backgroundColor: COLORS.bg },
  segment: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 10 },
  segmentActive: { backgroundColor: '#242a20' },
  segmentText: { color: COLORS.textDim, fontSize: 10, fontWeight: '700' },
  segmentTextActive: { color: COLORS.green },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, marginBottom: 14 },
  metric: { flex: 1, minWidth: 145, minHeight: 124, padding: 20, borderRightWidth: 1, borderBottomWidth: 1, borderColor: COLORS.border },
  metricLabel: { color: COLORS.textDim, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  metricValue: { color: COLORS.text, fontSize: 23, fontWeight: '600', marginTop: 25 },
  metricMeta: { color: COLORS.textDim, fontSize: 10, marginTop: 10 },
  negative: { color: COLORS.red },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  panel: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, padding: 22 },
  chartPanel: { flex: 1, minWidth: 300, minHeight: 320 },
  paymentPanel: { width: 300, minWidth: 280, minHeight: 320 },
  panelHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  panelTitle: { color: COLORS.text, fontSize: 18, fontWeight: '600', marginTop: 6 },
  muted: { color: COLORS.textDim, fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  bars: { flex: 1, height: 210, flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 28, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  barSlot: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '70%', minHeight: 5, backgroundColor: '#435331' },
  barLabel: { color: COLORS.textDim, fontSize: 8, marginTop: 8, height: 14 },
  emptyText: { color: COLORS.textDim, fontSize: 13, lineHeight: 20, paddingVertical: 30 },
  donut: { width: 150, height: 150, borderRadius: 75, borderWidth: 14, borderColor: COLORS.green, borderRightColor: '#3b413b', borderBottomColor: '#3b413b', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginVertical: 28 },
  donutHole: { alignItems: 'center' },
  donutValue: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  donutLabel: { color: COLORS.textDim, fontSize: 8, marginTop: 5 },
  legendRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, gap: 8 },
  legendDot: { width: 6, height: 6, backgroundColor: COLORS.green },
  legendDotMuted: { backgroundColor: '#555b55' },
  legendText: { flex: 1, color: COLORS.textDim, fontSize: 11 },
  legendValue: { color: COLORS.text, fontSize: 11, fontWeight: '700' },
});
