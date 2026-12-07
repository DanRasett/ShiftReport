import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme';

export default function DesignHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {action ? <View style={styles.action}>{action}</View> : <Text style={styles.date}>СЕГОДНЯ</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 126,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 26,
    paddingBottom: 28,
  },
  copy: { flex: 1, minWidth: 0 },
  eyebrow: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 9 },
  title: { color: COLORS.text, fontSize: 32, lineHeight: 36, fontWeight: '700', letterSpacing: -0.7 },
  subtitle: { color: COLORS.textDim, fontSize: 13, lineHeight: 19, marginTop: 10 },
  date: { color: COLORS.textDim, fontSize: 10, fontWeight: '700', letterSpacing: 1.1, marginLeft: 16, paddingBottom: 3 },
  action: { marginLeft: 16, paddingBottom: 2 },
});
