import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { initDatabase } from './db/database';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    try {
      initDatabase();
      setDbReady(true);
    } catch (error) {
      console.error('Error iniciando la base de datos:', error);
    }
  }, []);

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Cargando...</Text>
      </View>
    );
  }

  return <AppNavigator />;
}