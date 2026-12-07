import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Switch, TextInput,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { getWorkersWithSettings, updateWorkerSettings } from '../utils/storage';
import { COLORS } from '../theme';
import Animated from 'react-native-reanimated';
import { screenEntrance, useScreenMotion, useScreenMotionKey } from '../utils/screenMotion';
import DesignHeader from '../components/DesignHeader';

export default function WorkersSettingsScreen() {
  const screenMotionStyle = useScreenMotion();
  const screenMotionKey = useScreenMotionKey();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkers();
  }, []);

  const loadWorkers = async () => {
    setLoading(true);
    const data = await getWorkersWithSettings();
    setWorkers(data);
    setLoading(false);
  };

  const updateBaseSalary = (id: string, value: string) => {
    setWorkers(prev => prev.map(w => w.id === parseInt(id) ? { ...w, base_salary: value } : w));
  };

  const togglePercent = (id: string) => {
    setWorkers(prev => prev.map(w => w.id === parseInt(id) ? { ...w, calculate_percent: !w.calculate_percent } : w));
  };

  const toggleIncludeInSalary = (id: string) => {
    setWorkers(prev => prev.map(w => w.id === parseInt(id) ? { ...w, include_in_salary: w.include_in_salary === false ? true : false } : w));
  };

  const saveWorker = async (worker: any) => {
    const baseSalary = parseFloat(worker.base_salary) || 1400;
    await updateWorkerSettings(
      String(worker.id),
      baseSalary,
      worker.calculate_percent !== false,
      worker.include_in_salary !== false
    );
    Alert.alert('Сохранено', `Настройки для ${worker.first_name} ${worker.last_name} обновлены`);
  };

  if (loading) {
    return (
      <Animated.View key={screenMotionKey} entering={screenEntrance(0)} style={[styles.center, screenMotionStyle]}>
        <ActivityIndicator size="large" color={COLORS.green} />
      </Animated.View>
    );
  }

  return (
    <Animated.ScrollView key={screenMotionKey} style={[styles.container, screenMotionStyle]} contentContainerStyle={styles.content}>
      <Animated.View entering={screenEntrance(0)}>
        <DesignHeader eyebrow="КОМАНДА" title="Сотрудники" subtitle="Ставки, роли и параметры расчёта зарплаты." />
      </Animated.View>
      <View style={styles.teamToolbar}><View><Text style={styles.toolbarLabel}>ВСЕГО В КОМАНДЕ</Text><Text style={styles.toolbarValue}>{workers.length} сотрудников</Text></View><Text style={styles.toolbarMeta}>Настройки сохраняются отдельно для каждого</Text></View>
      {workers.map((worker, index) => (
        <Animated.View key={worker.id} entering={screenEntrance(70 + index * 45)} style={styles.card}>
          <View style={styles.staffTop}><Text style={styles.initials}>{[worker.first_name, worker.last_name].filter(Boolean).map((part: string) => part[0]).join('').slice(0, 2).toUpperCase() || '—'}</Text><View style={[styles.statusDot, worker.include_in_salary !== false && styles.statusOnline]} /></View>
          <Text style={styles.workerName}>
            {[worker.first_name, worker.last_name].filter(Boolean).join(' ') || worker.nickname || `ID: ${worker.id}`}
          </Text>
          <Text style={styles.role}>Роль: {worker.role || '—'}</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Базовая ставка (₽):</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(worker.base_salary || 1400)}
              onChangeText={(v) => updateBaseSalary(String(worker.id), v)}
            />
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Начислять проценты:</Text>
            <Switch
              value={worker.calculate_percent !== false}
              onValueChange={() => togglePercent(String(worker.id))}
              trackColor={{ false: COLORS.border, true: COLORS.green }}
              thumbColor={worker.calculate_percent !== false ? '#fff' : '#888'}
            />
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Учитывать в зарплате:</Text>
            <Switch
              value={worker.include_in_salary !== false}
              onValueChange={() => toggleIncludeInSalary(String(worker.id))}
              trackColor={{ false: COLORS.border, true: COLORS.green }}
              thumbColor={worker.include_in_salary !== false ? '#fff' : '#888'}
            />
          </View>

          <TouchableOpacity style={styles.saveBtn} onPress={() => saveWorker(worker)}>
            <Text style={styles.saveBtnText}>Сохранить</Text>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { paddingHorizontal: 20, paddingBottom: 48 },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700', marginBottom: 16 },
  teamToolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.card, padding: 18, marginBottom: 14 },
  toolbarLabel: { color: COLORS.textDim, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  toolbarValue: { color: COLORS.text, fontSize: 14, fontWeight: '600', marginTop: 6 },
  toolbarMeta: { color: COLORS.textDim, fontSize: 10 },
  card: { backgroundColor: COLORS.card, borderRadius: 0, padding: 20, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  staffTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  initials: { width: 35, height: 35, backgroundColor: '#252a25', color: '#aeb4ac', fontSize: 10, fontWeight: '900', textAlign: 'center', textAlignVertical: 'center' },
  statusDot: { width: 6, height: 6, backgroundColor: COLORS.borderStrong },
  statusOnline: { backgroundColor: COLORS.green },
  workerName: { color: COLORS.text, fontSize: 16, fontWeight: '700', marginTop: 17, marginBottom: 4 },
  role: { color: COLORS.textDim, fontSize: 13, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  label: { color: COLORS.textDim, fontSize: 14, flex: 1 },
  input: { backgroundColor: COLORS.inputBg, borderRadius: 0, padding: 10, color: COLORS.text, fontSize: 16, borderWidth: 1, borderColor: COLORS.border, width: 120, textAlign: 'center' },
  saveBtn: { backgroundColor: COLORS.green, borderRadius: 0, padding: 10, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: COLORS.bg, fontSize: 14, fontWeight: '800' },
});
