import React, { useState, useEffect } from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  StyleSheet,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import dayjs from "dayjs";
import { API_BASE } from '../utils/api';

interface ResumoVendas {
  totalGeral: string;
  totalPorCategoria: {
    [key: string]: string;
  };
  quantidade: number;
  vendasPorDiaECategoria?: {  // Corrigido para armazenar vendas por dia e categoria
    [dia: string]: {
      [categoria: string]: {
        total: number;
        quantidade: number;
      };
    };
  };
}

const categorias = ["todos", "Roupas", "Eletrônicos", "Cama, mesa e banho"];

export default function ResumoVendasScreen() {
  const [ocultarValores, setOcultarValores] = useState<boolean>(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string>("todos");
  const [loading, setLoading] = useState<boolean>(false);
  const [resumo, setResumo] = useState<ResumoVendas | null>(null);
  const [periodo, setPeriodo] = useState<number>(5); // padrão 7 dias
  const [customPeriodo, setCustomPeriodo] = useState<string>("");

  const fetchResumo = async (dias: number) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/vendas/filtrar?dias=${dias}`);
      const data = await response.json();

      setResumo({
        totalGeral: data.totalGeral,
        totalPorCategoria: data.totalPorCategoria || {},
        quantidade: data.quantidade || 0,
        vendasPorDiaECategoria: data.vendasPorDiaECategoria || {},
      });
    } catch (error) {
      console.error("Erro ao buscar resumo:", error);
      setResumo(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumo(periodo);
  }, [periodo]);

  const handleCustomPeriodo = () => {
    const dias = parseInt(customPeriodo);
    if (!dias || isNaN(dias)) return;
    setPeriodo(dias);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumo de Vendas</Text>

      {/* Filtros de Categorias */}
      <View style={styles.filtros1}>
        {categorias.map((cat) => {
          const ativa = categoriaSelecionada === cat || (cat === "todos" && !categoriaSelecionada);
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.botaoFiltro1, ativa && styles.botaoFiltroAtivo]}
              onPress={() => setCategoriaSelecionada(cat === "todos" ? "todos" : cat)}
            >
              <Text style={[styles.textoFiltro, ativa && styles.textoFiltroAtivo]}>
                {cat === "todos" ? "Todos" : cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Botão para ocultar valores */}
      <View style={styles.eyeIcon}>
        <TouchableOpacity onPress={() => setOcultarValores(!ocultarValores)}>
          <Ionicons
            name={ocultarValores ? "eye-off-outline" : "eye-outline"}
            size={26}
            color="#333"
          />
        </TouchableOpacity>
      </View>

      {/* Filtros por período */}
      <View style={styles.filtros}>
        {[5, 10, 15, 25, 30].map((d) => (
          <TouchableOpacity
            key={d}
            style={[styles.botaoFiltro, periodo === d && styles.botaoFiltroAtivo]}
            onPress={() => setPeriodo(d)}
          >
            <Text
              style={[styles.textoFiltro, periodo === d && styles.textoFiltroAtivo]}
            >
              {d} dias
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Período customizado */}
      <View style={styles.customPeriodoContainer}>
        <TextInput
          style={styles.inputCustom}
          placeholder="Outro período (dias)"
          keyboardType="numeric"
          value={customPeriodo}
          onChangeText={setCustomPeriodo}
        />
        <TouchableOpacity style={styles.botaoAplicar} onPress={handleCustomPeriodo}>
          <Text style={styles.textoAplicar}>Aplicar</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#007BFF" />
      ) : (
        resumo && (
          <View style={styles.card}>
            <Text style={styles.label}>Total Geral</Text>
            <Text style={styles.value}>
              {ocultarValores ? "•••••" : `R$ ${resumo.totalGeral}`}
            </Text>

            <Text style={[styles.label, { marginTop: 10 }]}>Totais por Categoria</Text>
            {categoriaSelecionada === "todos" ? (
              categorias.filter((cat) => cat !== "todos").map((cat) => (
                <Text key={cat} style={styles.value}>
                  {cat}: {ocultarValores ? "•••••" : `R$ ${resumo.totalPorCategoria[cat]}`}
                </Text>
              ))
            ) : (
              <Text style={styles.value}>
                {categoriaSelecionada}: {ocultarValores ? "•••••" : `R$ ${resumo.totalPorCategoria[categoriaSelecionada]}`}
              </Text>
            )}

            {/* Exibe as vendas diárias em pequenos cards */}
            <Text style={[styles.label, { marginTop: 10 }]}>Vendas por Dia</Text>
            {resumo.vendasPorDiaECategoria &&
              Object.entries(resumo.vendasPorDiaECategoria).map(([dia, categorias]) => {
                const totalDia = Object.values(categorias).reduce((acc, cat) => acc + cat.total, 0); // Soma total do dia
                return (
                  <View key={dia} style={styles.cardDia}>
                    <Text style={styles.diaLabel}>{`Vendas em ${dayjs(dia).format("DD/MM")}`}</Text>
                    {categoriaSelecionada === "todos" ? (
  Object.entries(categorias).map(([cat, { total, quantidade }]) => (
    <View key={cat} style={styles.cardSub}>
      <Text style={styles.categoriaNome}>
        {cat}: 
      </Text>
      <Text style={styles.valorCategoria}>
        {ocultarValores ? "•••••" : `R$ ${total.toFixed(2)}`}
      </Text>
      <Text style={styles.categoriaNome}>Quantidade: {quantidade}</Text>
    </View>
  ))
) : (
  categorias[categoriaSelecionada] && (
    <View style={styles.cardSub}>
      <Text style={styles.categoriaNome}>
        {categoriaSelecionada}: 
      </Text>
      <Text style={styles.valorCategoria}>
        {ocultarValores ? "•••••" : `R$ ${categorias[categoriaSelecionada]?.total.toFixed(2)}`}
      </Text>
      <Text style={styles.categoriaNome}>
        Quantidade: {categorias[categoriaSelecionada]?.quantidade}
      </Text>
    </View>
  )
)}

                    {/* Exibe a soma de todas as categorias para o dia selecionado */}
                    {categoriaSelecionada === "todos" && (
                      <View style={styles.somaDia}>
                        <Text style={styles.value}>Total do Dia: R$ {totalDia.toFixed(2)}</Text>
                      </View>
                    )}
                  </View>
                );
              })}

            <Text style={[styles.label, { marginTop: 10 }]}>Quantidade de vendas no período</Text>
            <Text style={styles.value}>{resumo.quantidade}</Text>
          </View>
        )
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  filtros: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  botaoFiltro1: {
    padding: 10,
    backgroundColor: "#ddd",
    borderRadius: 10,
    flexBasis: "48%",
    alignItems: "center",
  },
  filtros1: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 10,
  },
  botaoFiltroAtivo: {
    backgroundColor: "#fdd4e6",
  },
  textoFiltro: {
    color: "#333",
  },
  textoFiltroAtivo: {
    color: "#fff",
    fontWeight: "bold",
  },
  customPeriodoContainer: {
    flexDirection: "row",
    marginBottom: 15,
    gap: 10,
  },
  inputCustom: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  botaoAplicar: {
    backgroundColor: "#28a745",
    paddingHorizontal: 15,
    justifyContent: "center",
    borderRadius: 6,
  },
  textoAplicar: {
    color: "#fff",
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#fef6e9",
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  value: {
    fontSize: 22,
    color: '#DAA520',
    marginTop: 10,
  },
  cardDia: {
    backgroundColor: "#fef6e9",
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  cardSub: {
    marginTop: 8,
  },
  diaLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  eyeIcon: {
    position: "absolute",
    top: 20,
    right: 20,
  },
  somaDia: {
    marginTop: 10,
    backgroundColor: "#fef6e9",
    padding: 8,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 2 },
    shadowRadius: 4,
    elevation: 3,
    
  },
  botaoFiltro: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#ccc",
    borderRadius: 6,
  },
  valorCategoria: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#DAA520", // Cor dourada para o valor
  },
   categoriaNome: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000", // Cor preta para o nome da categoria
  },
});
