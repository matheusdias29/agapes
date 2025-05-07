import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App'; // ajuste o caminho se necessário

type VendasScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Vendas'>;

type Props = {
  navigation: VendasScreenNavigationProp;
};

const Vendas = ({ navigation }: Props) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Escolha a Categoria</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('ComprasPorCategoria', { categoria: 'cama, mesa e banho' })}
      >
        <Text style={styles.buttonText}>Cama, Mesa e Banho</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('ComprasPorCategoria', { categoria: 'Roupas' })}
      >
        <Text style={styles.buttonText}>Roupas</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('ComprasPorCategoria', { categoria: 'Eletrônicos' })}
      >
        <Text style={styles.buttonText}>Eletrônicos</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30 },
  button: {
    backgroundColor: '#007BFF',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 12,
    width: '90%',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default Vendas;
