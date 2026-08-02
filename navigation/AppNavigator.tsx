import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import ProductsScreen from '../screens/ProductsScreen';
import ShoppingScreen from '../screens/shopingsScreens';
import ScreenStatistics from '../screens/ScreenStatistics';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'list';

            if (route.name === 'Compra') iconName = 'cart';
            else if (route.name === 'Productos') iconName = 'pricetags';
            else if (route.name === 'Estadísticas') iconName = 'stats-chart';

            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Compra" component={ShoppingScreen} />
        <Tab.Screen name="Productos" component={ProductsScreen} />
        <Tab.Screen name="Estadísticas" component={ScreenStatistics} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}