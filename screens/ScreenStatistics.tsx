import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ScreenStatistics() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Estadísticas</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold' },
});