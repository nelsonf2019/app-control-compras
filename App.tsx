import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { initDatabase, sincronizarCatalogoLocal } from './db/database';
import { obtenerCatalogoCompleto } from './db/catalogoApi';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    const iniciar = async () => {
      try {
        initDatabase();
        setDbReady(true); // la app ya es usable, no esperamos la sincronización

        // Sincronización en segundo plano, sin bloquear la pantalla
        const catalogoRemoto = await obtenerCatalogoCompleto();
        sincronizarCatalogoLocal(catalogoRemoto);
      } catch (error) {
        console.error('Error iniciando la app:', error);
        setDbReady(true);
      }
    };

    iniciar();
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