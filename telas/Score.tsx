import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, TextInput, ScrollView } from 'react-native';
import { API_BASE } from '../utils/api';
import { Ionicons } from '@expo/vector-icons';
import { VictoryChart, VictoryBar, VictoryAxis, VictoryTheme } from 'victory-native';
import PieChart from 'react-native-pie-chart';

interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  bairro: string;
  obs?: string;
}

interface ParcelaDetalhe {
  valorParcela: number | string;
  numero: number;
  paga: boolean;
  vencimento: string;
  dataPagamento?: string;
}

interface Venda {
  idCliente: string;
  nomeCliente: string;
  categoria?: string;
  parcelasDetalhes?: ParcelaDetalhe[];
}

interface ScoreResumo {
  categorias: {
    excelente: number;
    otimo: number;
    bom: number;
    ruim: number;
    pessimo: number;
  };
  totalParcelasConsideradas: number;
  detalhes?: any[];
}

const ScoreScreen = () => {
  // estados do score devem ficar dentro do componente
  const [scoreResumo, setScoreResumo] = useState<ScoreResumo | null>(null);
  const [loadingScore, setLoadingScore] = useState(false);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(true);
  const [busca, setBusca] = useState('');
  const [bairroFiltro, setBairroFiltro] = useState<string>('');

  const [selecionado, setSelecionado] = useState<Cliente | null>(null);
  const [vendasCliente, setVendasCliente] = useState<Venda[]>([]);
  const [loadingVendas, setLoadingVendas] = useState(false);

  useEffect(() => {
    const fetchClientes = async () => {
      try {
        const resp = await fetch(`${API_BASE}/clientes`);
        const data = await resp.json();
        setClientes(Array.isArray(data) ? data : data?.clientes || []);
      } catch (e) {
        console.error('Erro ao carregar clientes:', e);
      } finally {
        setLoadingClientes(false);
      }
    };
    fetchClientes();
  }, []);

  const clientesFiltrados = useMemo(() => {
    return clientes.filter((c) => {
      const matchNome = c.nome.toLowerCase().includes(busca.toLowerCase());
      const matchBairro = bairroFiltro ? c.bairro === bairroFiltro : true;
      return matchNome && matchBairro;
    });
  }, [clientes, busca, bairroFiltro]);

  const carregarVendasDoCliente = async (cliente: Cliente) => {
    setSelecionado(cliente);
    setLoadingVendas(true);
    setLoadingScore(true);
    try {
      const resp = await fetch(`${API_BASE}/vendas?idCliente=${encodeURIComponent(cliente.id)}`);
      const data = await resp.json();
      let listas: Venda[] = [];
      if (Array.isArray(data)) {
        listas = data;
      } else {
        if (data?.vendas?.vendas) listas.push(...data.vendas.vendas);
        if (data?.finalizados?.vendas) listas.push(...data.finalizados.vendas);
        if (data?.vendas && Array.isArray(data.vendas)) listas.push(...data.vendas);
      }
      setVendasCliente(listas);

      try {
        const respScore = await fetch(`${API_BASE}/score-cliente?idCliente=${encodeURIComponent(cliente.id)}`);
        const dataScore = await respScore.json();
        setScoreResumo(dataScore);
      } catch (e) {
        console.error('Erro ao buscar score do cliente:', e);
        setScoreResumo(null);
      }

    } catch (e) {
      console.error('Erro ao buscar vendas do cliente:', e);
    } finally {
      setLoadingVendas(false);
      setLoadingScore(false);
    }
  };


const slicesScore = useMemo(() => {
  const cat = scoreResumo?.categorias;
  if (!cat) return [];
  return [
    { value: cat.excelente || 0, color: '#4CAF50', label: 'Excelente' },
    { value: cat.otimo || 0, color: '#8BC34A', label: 'Ótimo' },
    { value: cat.bom || 0, color: '#FFC107', label: 'Bom' },
    { value: cat.ruim || 0, color: '#FF7043', label: 'Ruim' },
    { value: cat.pessimo || 0, color: '#F44336', label: 'Péssimo' },
  ];
}, [scoreResumo]);

  const calcularMetricas = useMemo(() => {
    const totalParcelas = vendasCliente.reduce((acc, v) => acc + (v.parcelasDetalhes?.length || 0), 0);
    const pagas = vendasCliente.reduce(
      (acc, v) => acc + (v.parcelasDetalhes?.filter((p) => p.paga).length || 0),
      0
    );
    const hoje = new Date();
    const atrasadas = vendasCliente.reduce(
      (acc, v) => acc + (v.parcelasDetalhes?.filter((p) => !p.paga && new Date(p.vencimento) < hoje).length || 0),
      0
    );
    const pendentes = Math.max(0, totalParcelas - pagas);

    const score = Math.round(
      Math.max(0, Math.min(100, ((pagas - atrasadas) / Math.max(1, totalParcelas)) * 100))
    );

    return { totalParcelas, pagas, atrasadas, pendentes, score };
  }, [vendasCliente]);

  // Adiciona slices para gráfico de pizza (igual Despezas)
  const slicesCliente = useMemo(() => {
    return [
      { value: calcularMetricas.pagas, color: '#4CAF50', label: 'Pagas' },
      { value: calcularMetricas.pendentes, color: '#FFC107', label: 'Pendentes' },
      { value: calcularMetricas.atrasadas, color: '#FF6347', label: 'Atrasadas' },
    ];
  }, [calcularMetricas]);
  const resetSelecao = () => {
     setScoreResumo(null);
     setLoadingScore(false);
     setSelecionado(null);
     setVendasCliente([]);
     setLoadingVendas(false);
   };

  if (selecionado) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={resetSelecao}>
            <Ionicons name="arrow-back" size={22} color="#000" />
            <Text style={styles.backText}>Voltar</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Score do Cliente</Text>
        <Text style={styles.subTitle}>{selecionado.nome}</Text>

        {loadingVendas ? (
          <ActivityIndicator size="large" color="#007BFF" />
        ) : (
          <View style={styles.card}>
            <Text style={styles.scoreLabel}>Score: {calcularMetricas.score}/100</Text>
            {/* Gráfico de pizza igual à tela Despezas */}
            <View style={{ alignItems: 'center', minHeight: 240 }}>
  {loadingScore ? (
    <ActivityIndicator size="large" color="#007BFF" />
  ) : (() => {
    const totalSeries = slicesScore.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
    if (totalSeries > 0) {
      return (
        <PieChart
          widthAndHeight={220}
          series={slicesScore.map(({ value, color }) => ({ value, color }))}
        />
      );
    }
    return (
      <View style={styles.semDadosChart}>
        <Ionicons name="pie-chart-outline" size={40} color="#999" />
        <Text style={styles.semDadosText}>Sem dados de score</Text>
      </View>
    );
  })()}
</View>

<View style={{ marginTop: 20 }}>
  {(() => {
    const totalSeries = slicesScore.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
    if (totalSeries <= 0) return null;
    return (
      <>
        {slicesScore.map((slice, index) => (
          <View key={index} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: slice.color, marginRight: 8 }} />
            <Text>
              {slice.label}: {((Number(slice.value) / totalSeries) * 100).toFixed(1)}%
            </Text>
          </View>
        ))}
      </>
    );
  })()}
</View>

            {/* Métricas resumidas */}
            <View style={styles.metricsRow}>
              <Text style={styles.metric}>Total parcelas: {calcularMetricas.totalParcelas}</Text>
              <Text style={styles.metric}>Pagas: {calcularMetricas.pagas}</Text>
              <Text style={styles.metric}>Pendentes: {calcularMetricas.pendentes}</Text>
              <Text style={styles.metric}>Atrasadas: {calcularMetricas.atrasadas}</Text>
            </View>
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Score por Cliente</Text>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={20} color="#000" style={{ marginRight: 8 }} />
        <TextInput
          placeholder="Buscar cliente por nome"
          value={busca}
          onChangeText={setBusca}
          style={styles.inputBusca}
        />
      </View>

      {loadingClientes ? (
        <ActivityIndicator size="large" color="#007BFF" />
      ) : (
        <FlatList
          data={clientesFiltrados}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.item} onPress={() => carregarVendasDoCliente(item)}>
              <View>
                <Text style={styles.itemNome}>{item.obs ? `${item.obs} - ${item.nome}` : item.nome}</Text>
                <Text style={styles.itemBairro}>{item.bairro}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#333" />
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={styles.noData}>Nenhum cliente encontrado.</Text>}
          contentContainerStyle={{ paddingBottom: 30 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#FEF6E9',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  subTitle: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  inputBusca: {
    flex: 1,
    borderWidth: 0,
    paddingVertical: 6,
    color: '#000',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fdd4e6',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  itemNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  itemBairro: {
    fontSize: 14,
    color: '#333',
  },
  noData: {
    textAlign: 'center',
    color: '#777',
    marginTop: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backText: {
    fontSize: 16,
    color: '#000',
    marginLeft: 6,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    elevation: 3,
  },
  scoreLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9b683e',
    marginBottom: 8,
    textAlign: 'center',
  },
  metricsRow: {
    marginTop: 10,
    gap: 4,
  },
  metric: {
    color: '#000',
    fontSize: 14,
  },
  semDadosChart: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  semDadosText: {
    color: '#666',
    fontSize: 14,
  },
});

export default ScoreScreen;