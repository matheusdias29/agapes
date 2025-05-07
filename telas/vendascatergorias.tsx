import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, FlatList } from 'react-native';
import { NavigationContainer } from '@react-navigation/native'; // Mover para o topo
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();

// Tipo de parâmetros para navegação
export type RootStackParamList = {
  Home: undefined;
};

const App = () => {
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [vendas, setVendas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchVendas = async (categoria: string) => {
    setLoading(true);
    try {
      const response = await fetch('http://<SEU_IP_LOCAL>:3000/vendas'); // Substitua com o seu IP
      const data = await response.json();
      const filtradas = data.filter((venda: any) => venda.categoria.toLowerCase() === categoria.toLowerCase());
      setVendas(filtradas);
    } catch (error) {
      console.error('Erro ao buscar vendas:', error);
    } finally {
      setLoading(false);
    }
  };

  // Função para exibir as compras de uma categoria
  const handleCategoriaSelecionada = (categoria: string) => {
    setCategoriaSelecionada(categoria);
    fetchVendas(categoria);
  };

  return (
    <View style={styles.container}>
      {!categoriaSelecionada ? (
        <>
          <Text style={styles.title}>Ver Compras por Categoria</Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => handleCategoriaSelecionada('Cama, mesa e banho')}
          >
            <Text style={styles.buttonText}>Cama, mesa e banho</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => handleCategoriaSelecionada('Roupas')}
          >
            <Text style={styles.buttonText}>Roupas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => handleCategoriaSelecionada('Eletrônicos')}
          >
            <Text style={styles.buttonText}>Eletrônicos</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.title}>Compras de: {categoriaSelecionada}</Text>
          
          {loading ? (
            <ActivityIndicator size="large" color="#007BFF" />
          ) : (
            <>
              {vendas.length === 0 ? (
                <Text style={styles.noData}>Nenhuma compra encontrada.</Text>
              ) : (
                <FlatList
                  data={vendas}
                  keyExtractor={(_, index) => index.toString()}
                  renderItem={({ item }) => (
                    <View style={styles.card}>
                      <Text style={styles.produto}>{item.produto}</Text>
                      <Text>Cliente: {item.nomeCliente}</Text>
                      <Text>Valor: R$ {item.valor}</Text>
                      <Text>Parcelas: {item.parcelas} x R$ {item.valorParcela.toFixed(2)}</Text>
                      <Text>Vencimento: {item.vencimento}</Text>
                      <Text>Data: {new Date(item.data).toLocaleDateString()}</Text>
                    </View>
                  )}
                />
              )}
            </>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f8ff', padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  button: {
    backgroundColor: '#007BFF',
    padding: 15,
    marginVertical: 10,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
    elevation: 3,
  },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  card: {
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    elevation: 2,
  },
  produto: { fontWeight: 'bold', fontSize: 18, marginBottom: 5 },
  noData: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#888' },
});

// Colocar o NavigationContainer apenas uma vez, no topo
export default function Root() {
  return (
    <NavigationContainer>
      <App />
    </NavigationContainer>
  );
}
