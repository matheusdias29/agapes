import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './telas/home';
import Novasvendas from './telas/novavenda';
import Vendas from './telas/vendas';
import Clientes from './telas/clientes';
import ComprasPorCategoria from './telas/vendascatergorias';
import FinancasScreen from './telas/FinancasScreen';

const Stack = createNativeStackNavigator();

export type RootStackParamList = {
  Home: undefined;
  Vendas: undefined;
  ComprasPorCategoria: { categoria: string }; // <-- Essa tela vai mostrar compras por categoria
};

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Novasvendas" component={Novasvendas} />
        <Stack.Screen name="Vendas" component={Vendas} />
        <Stack.Screen name="Clientes" component={Clientes} />
        <Stack.Screen name="ComprasPorCategoria" component={ComprasPorCategoria} />
        <Stack.Screen name="FinancasScreen" component={FinancasScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
