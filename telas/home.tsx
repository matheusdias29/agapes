import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { NavigationProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/FontAwesome';

type RootStackParamList = {
  Home: undefined;
  Novasvendas: undefined;
  Vendas: undefined;
  Clientes: undefined;
  FinancasScreen: undefined;
};

type HomeScreenProps = {
  navigation: NavigationProp<RootStackParamList, 'Home'>;
};

const HomeScreen = ({ navigation }: HomeScreenProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bem vindo de volta!</Text>

      <View style={styles.buttonGrid}>
        <TouchableOpacity
          style={styles.squareButton}
          onPress={() => navigation.navigate('Novasvendas')}
        >
          <Icon name="shopping-cart" size={40} color="#000" />
          <Text style={styles.buttonLabel}>Nova Venda</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.squareButton}
          onPress={() => navigation.navigate('Vendas')}
        >
          <Icon name="list-alt" size={40} color="#000" />
          <Text style={styles.buttonLabel}>Vendas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.squareButton}
          onPress={() => navigation.navigate('Clientes')}
        >
          <Icon name="users" size={40} color="#000" />
          <Text style={styles.buttonLabel}>Clientes</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.squareButton}
          onPress={() => navigation.navigate('FinancasScreen')}
        >
          <Icon name="line-chart" size={40} color="#000" />
          <Text style={styles.buttonLabel}>Finanças</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 100,
    alignItems: 'center',
    backgroundColor: '#FEF6E9',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 30,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 20,
    rowGap: 20,
  },
  squareButton: {
    width: 140,
    height: 140,
    backgroundColor: '#fdd4e6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    margin: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  buttonLabel: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 10,
  },
});

export default HomeScreen;
