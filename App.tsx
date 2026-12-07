import React from 'react';
import { StatusBar, TouchableOpacity, Text, StyleSheet, View, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import ShiftScreen from './src/screens/ShiftScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import GoodsScreen from './src/screens/GoodsScreen';
import SalaryScreen from './src/screens/SalaryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import WorkersSettingsScreen from './src/screens/WorkersSettingsScreen';
import { AuthProvider, useAuth } from './src/utils/AuthContext';
import DashboardScreen from './src/screens/DashboardScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import EditReportScreen from './src/screens/EditReportScreen';
import { COLORS } from './src/theme';
import DesignApp from './src/web/DesignApp';

const Drawer = createDrawerNavigator();

function CustomDrawerContent(props: any) {
  return (
    <DrawerContentScrollView {...props} style={{ backgroundColor: COLORS.bg }}>
      <View style={styles.drawerHeader}>
        <View style={styles.brandRow}>
          <View style={styles.drawerMark}><Text style={styles.drawerMarkText}>S</Text></View>
          <View>
            <Text style={styles.drawerTitle}>SHIFT REPORT</Text>
            <Text style={styles.drawerSubtitle}>РАБОЧАЯ СИСТЕМА</Text>
          </View>
        </View>
      </View>
      <DrawerItemList {...props} />
    </DrawerContentScrollView>
  );
}

const AppDrawer = () => {
  const { userRoles, logout } = useAuth();
  const isManagerOrOwner = userRoles.some(r =>
    r.toLowerCase().includes('manager') || r.toLowerCase().includes('owner') || r.toLowerCase().includes('admin')
  );

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.bg, borderBottomWidth: 1, borderBottomColor: COLORS.border },
        headerShadowVisible: false,
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
        drawerStyle: { backgroundColor: '#0c0e0c', borderRightColor: COLORS.border, borderRightWidth: 1 },
        drawerActiveBackgroundColor: COLORS.greenBg,
        drawerActiveTintColor: COLORS.green,
        drawerInactiveTintColor: COLORS.textDim,
        drawerLabelStyle: { fontSize: 13, fontWeight: '600' },
        drawerItemStyle: { borderRadius: 0, marginHorizontal: 14, marginVertical: 2 },
        headerRight: () => (
          <View style={styles.headerActions}>
            <View style={styles.liveStatus}><View style={styles.liveDot} /><Text style={styles.liveText}>СИСТЕМА РАБОТАЕТ</Text></View>
            <TouchableOpacity onPress={() => logout()} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Выйти</Text>
            </TouchableOpacity>
          </View>
        ),
      }}
    >
      <Drawer.Screen name="Дашборд" component={DashboardScreen} options={{ title: 'Dashboard', headerShown: false }} />
      <Drawer.Screen name="Смена" component={ShiftScreen} options={{ title: 'Сдача смены' }} />
      <Drawer.Screen name="Отчёты" component={ReportsScreen} options={{ title: 'Отчёты' }} />
      <Drawer.Screen name="Товар" component={GoodsScreen} options={{ title: 'Инвентаризация' }} />
      {isManagerOrOwner && (
        <Drawer.Screen name="Зарплата" component={SalaryScreen} options={{ title: 'Расчёт зарплаты' }} />
      )}
      {isManagerOrOwner && (
        <Drawer.Screen name="Сотрудники" component={WorkersSettingsScreen} options={{ title: 'Сотрудники' }} />
      )}
      <Drawer.Screen name="История" component={HistoryScreen} options={{ title: 'История отчётов' }} />
      <Drawer.Screen name="Настройки" component={SettingsScreen} options={{ title: 'Настройки' }} />
      <Drawer.Screen name="EditReport" component={EditReportScreen} options={{ title: 'Редактирование отчёта', drawerItemStyle: { display: 'none' } }} />
    </Drawer.Navigator>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      {Platform.OS === 'web' ? (
        <DesignApp />
      ) : (
        <NavigationContainer>
          <AppDrawer />
        </NavigationContainer>
      )}
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  drawerHeader: {
    paddingHorizontal: 24,
    height: 82,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  drawerMark: { width: 36, height: 36, backgroundColor: COLORS.green, alignItems: 'center', justifyContent: 'center' },
  drawerMarkText: { color: COLORS.bg, fontSize: 20, fontWeight: '900' },
  drawerTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  drawerSubtitle: {
    color: COLORS.textDim,
    fontSize: 9,
    marginTop: 5,
    letterSpacing: 1.5,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 18, marginRight: 16 },
  liveStatus: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  liveDot: { width: 6, height: 6, backgroundColor: COLORS.green },
  liveText: { color: COLORS.textDim, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  logoutBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.red,
    borderRadius: 0,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  logoutText: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: '600',
  },
});
