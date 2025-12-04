import 'react-native-gesture-handler';
import 'react-native-reanimated';
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createStackNavigator } from '@react-navigation/stack';
import { Platform } from 'react-native';
import HomeScreen from './telas/home';
import Novasvendas from './telas/novavenda';
import Vendas from './telas/vendas';
import Clientes from './telas/clientes';
import ComprasPorCategoria from './telas/vendascatergorias';
import FinancasScreen from './telas/FinancasScreen';
import DIA from './telas/DIA';
import Despezas from './telas/Depesas';
import VENDA from './telas/VENDA';
import Score from './telas/Score';
import Estoque from './telas/Estoque';

const Stack = Platform.OS === 'web' ? createStackNavigator() : createNativeStackNavigator();

export type RootStackParamList = {
  Home: undefined;
  Novasvendas: undefined;
  Vendas: undefined;
  Clientes: undefined;
  ComprasPorCategoria: { categoria: string };
  FinancasScreen: undefined;
  DIA: undefined;
  VENDA: undefined;
  Despesas: undefined;
  Score: undefined;
  Estoque: undefined;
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
        <Stack.Screen name="DIA" component={DIA} />
        <Stack.Screen name="VENDA" component={VENDA} />
        <Stack.Screen name="Despesas" component={Despezas} />
        <Stack.Screen name="Score" component={Score} />
        <Stack.Screen name="Estoque" component={Estoque} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
