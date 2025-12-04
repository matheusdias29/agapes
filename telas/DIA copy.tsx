import { ScrollView, View, Text, Dimensions, TouchableOpacity, StyleSheet, Modal, TextInput, Button } from 'react-native';
import PieChart, { Slice } from 'react-native-pie-chart';
import React, { useState, useEffect } from "react";
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import { API_BASE } from '../utils/api';

// Categorias principais
const categorias = ["todos", "Roupas", "Eletrônicos", "Cama, mesa e banho"];

// Cores atribuídas às categorias e subcategorias
const categoriasCores = {
  Roupas: '#FF6347',
  Eletrônicos: '#4CAF50',
  'Cama, mesa e banho': '#FFC107',
  salario: '#FF6347',
  fornecedores: '#4CAF50',
  despesasFixas: '#FFC107',
  extra: '#2196F3',
};

const TesteGrafico = () => {
  const chartWidth = Dimensions.get('window').width - 60; // Largura do gráfico
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string>("todos");
  const [despesasPorCategoria, setDespesasPorCategoria] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [valor, setValor] = useState('');
  const [tipoPagamento, setTipoPagamento] = useState('dinheiro');
  const [subcategoria, setSubcategoria] = useState('salario');
  const [showdataDespesaPicker, setShowdataDespesaPicker] = useState(false);
  const [dataDespesa, setdataDespesa] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [vencimentoFinal, setVencimentoFinal] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
type LocalSlice = {
  value: number
  color: string
  label?: string
}

// Seu estado agora é um array de Slice
const [slices, setSlices] = useState<Slice[]>([
  { value: 100, color: '#FF0000' },
  { value: 200, color: '#00FF00' },
  { value: 50,  color: '#0000FF' },
]);


  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`${API_BASE}/despesas`);
        const result = await response.json();
        console.log('Dados recebidos:', result);  // Verificando os dados recebidos

        // Armazenar dados da API
        setDespesasPorCategoria(result);

        
       if (!despesasPorCategoria) return;

  const resultado = categoriaSelecionada === "todos"
    ? calcularPorcentagens1("todos")
    : calcularPorcentagensSubcategorias(categoriaSelecionada);

  setSlices(resultado);

        // Marca o carregamento como concluído
        setLoading(false);
      } catch (error) {
        console.error('Erro ao obter dados:', error);
        setLoading(false);  // Em caso de erro, para o carregamento
      }
    };

    fetchData();
  }, []); // Chama a função apenas na primeira renderização da página


 useEffect(() => {
  if (!despesasPorCategoria) return;

  const resultado = categoriaSelecionada === "todos"
    ? calcularPorcentagens1("todos")
    : calcularPorcentagensSubcategorias(categoriaSelecionada);

  setSlices(resultado);
}, [categoriaSelecionada, despesasPorCategoria]);
  // Tipando explicitamente o tipo de subcategorias como um objeto com valores numéricos
 

  // Função para calcular as porcentagens das subcategorias ou categorias principais
  // Função para calcular as porcentagens das categorias principais e subcategorias


// Função para calcular as porcentagens das categorias principais (sem subcategorias)

// Função que calcula categorias principais e RETORNA os arrays
const calcularPorcentagens1 = (categoria: string) => {
  const slicesTemp: { value: number; color: string; label: string }[] = [];

  if (categoria === "todos" && despesasPorCategoria) {
    const totais = despesasPorCategoria.totaisCategorias || {};
    for (const key in totais) {
      const categoriaData = totais[key];
      if (categoriaData) {
        const valor = Number(categoriaData.valor) || 0;
        slicesTemp.push({
          value: valor,
          color: categoriasCores[key as keyof typeof categoriasCores] || '#000',
          label: { text: key },
        });
      }
    }
  }

  return slicesTemp;
};


// Função que calcula subcategorias e RETORNA os arrays
const calcularPorcentagensSubcategorias = (categoria: string) => {
  const slicesTemp: { value: number; color: string; label: string }[] = [];

  if (categoria !== "todos" && despesasPorCategoria) {
    const categoriaData = despesasPorCategoria.totaisCategorias?.[categoria];
    if (categoriaData) {
      const subcategoriasTyped: Record<string, number> = categoriaData.subcategorias || {};
      for (const [sub, value] of Object.entries(subcategoriasTyped)) {
        const valNum = Number(value) || 0;
        slicesTemp.push({
          value: valNum,
          color: categoriasCores[sub as keyof typeof categoriasCores] || '#000',
          label: sub,
        });
      }
    }
  }

  return slicesTemp;
};

// useEffect que aplica os arrays ao estado (chama as funções que retornam valores)
useEffect(() => {
  if (!despesasPorCategoria) return;

  const resultado = categoriaSelecionada === "todos"
    ? calcularPorcentagens1("todos")
    : calcularPorcentagensSubcategorias(categoriaSelecionada);

  setSlices(resultado);
}, [categoriaSelecionada, despesasPorCategoria]);
// Usar o useEffect para atualizar o gráfico conforme a categoria selecionada



if (loading) {
  return <Text>Carregando dados...</Text>;  // Mostra uma mensagem enquanto os dados estão sendo carregados
}

  const handleDateChange = (event: any, selectedDate: Date | undefined) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(false);
    const localDate = new Date(currentDate.getTime() - currentDate.getTimezoneOffset() * 60000);
    setVencimentoFinal(localDate.toISOString().split('T')[0]);
  };


  const handleSubmitDespesa = async () => {
    const despesa = {
      categoria: categoriaSelecionada,
      subcategoria,
      titulo,
      valor,
      tipoPagamento,
      dataDespesa
    };

    try {
      const response = await fetch(`${API_BASE}/despesas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(despesa),
      });

      const result = await response.json();
      console.log('Despesa enviada com sucesso:', result);

      setModalVisible(false);
    } catch (error) {
      console.error('Erro ao enviar a despesa:', error);
    }
  };

  const capitalize = (text: string) => {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};
 

  return (
    <ScrollView style={{ padding: 20 }}>

      {/* Filtros por categoria */}
      <View style={styles.filtros}>
  {categorias.map((cat) => {
    const ativa = categoriaSelecionada === cat || (cat === "todos" && !categoriaSelecionada);
    return (
      <TouchableOpacity
        key={cat}
        style={[styles.botaoFiltro1, ativa && styles.botaoFiltroAtivo]}
        onPress={() => setCategoriaSelecionada(cat === "todos" ? "todos" : cat)}
      >
        <Text style={[styles.textoFiltro, ativa && styles.textoFiltroAtivo]}>
          {cat}
        </Text>
      </TouchableOpacity>
    );
  })}
</View>


      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: "center" }}>Despesas</Text>

      <View style={{ alignItems: 'center' }}>
  <PieChart
  widthAndHeight={220}
  series={slices}
  cover={{ radius: 0.5, color: '#FFF' }}
  />
</View>



<View style={{ marginTop: 20 }}>
  {slices.map((slice, index) => (
  <View key={index} style={{ flexDirection: "row", alignItems: "center", marginBottom: 5 }}>
    <View
      style={{
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: slice.color,
        marginRight: 8,
      }}
    />
    <Text>
      {(slice.label?.text ?? '')}: {((slice.value / slices.reduce((a, b) => a + b.value, 0)) * 100).toFixed(1)}%
    </Text>
  </View>
))}
</View>

      {/* Adicionar nova despesa */}
      {categoriaSelecionada !== "todos" && (
        <TouchableOpacity style={styles.botaoFiltro1} onPress={() => setModalVisible(true)}>
          <Text style={styles.textoFiltro}>Adicionar Despesa</Text>
        </TouchableOpacity>
      )}

      
      {/* Modal para preencher nova despesa */}
      <Modal visible={modalVisible} animationType="slide" transparent>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContainer}>
      <Text style={styles.modalTitle}>Adicionar Despesa</Text>

      {/* Picker Categoria */}
      <Picker
  selectedValue={subcategoria}
  onValueChange={setSubcategoria}
  style={styles.pickerBox}
>
  <Picker.Item label="Selecione uma Categoria" value="sem categoria" />
  <Picker.Item label="Salário" value="salario" />
  <Picker.Item label="Fornecedores" value="fornecedores" />
  <Picker.Item label="Despesas Fixas" value="despesasFixas" />
  <Picker.Item label="Extra" value="extra" />
</Picker>

<TextInput
  placeholder="Título"
  value={titulo}
  onChangeText={setTitulo}
  style={styles.input1}
/>

<TextInput
  placeholder="Valor"
  value={valor}
  onChangeText={setValor}
  keyboardType="numeric"
  style={styles.input1}
/>

{/* Picker Forma de pagamento (com borda) */}
<Picker
  selectedValue={tipoPagamento}
  onValueChange={setTipoPagamento}
  style={styles.pickerBox}
>
  <Picker.Item label="Selecione a Forma de Pagamento" value="Sem pagamento" />
  <Picker.Item label="Cheque" value="cheque" />
  <Picker.Item label="Pix" value="pix" />
  <Picker.Item label="Cartão" value="cartao" />
</Picker>

      <TouchableOpacity style={styles.dateButton} onPress={() => setShowdataDespesaPicker(true)}>
        <Text style={styles.dateText}>
          {dataDespesa ? `Data da venda: ${dayjs(dataDespesa).format('DD/MM/YYYY')}` : 'Selecione a data da venda'}
        </Text>
      </TouchableOpacity>

      {showdataDespesaPicker && (
        <DateTimePicker
          value={new Date()}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowdataDespesaPicker(false);
            if (selectedDate) {
              const localDate = new Date(selectedDate.getTime() - selectedDate.getTimezoneOffset() * 60000);
              setdataDespesa(localDate.toISOString().split('T')[0]);
            }
          }}
        />
      )}

      <View style={styles.buttonRow}>
        <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={handleSubmitDespesa}>
          <Text style={styles.buttonText}>Salvar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.modalButton, styles.closeButton]} onPress={() => setModalVisible(false)}>
          <Text style={styles.buttonText}>Fechar</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>
{categoriaSelecionada === "todos" && despesasPorCategoria && (
  <View style={styles.resumoContainer}>
    <Text style={styles.resumoTitulo}>Resumo Geral</Text>
    <Text style={styles.totalGeral}>Total Geral: R$ {despesasPorCategoria.totalGeral.toFixed(2)}</Text>

    {Object.entries(despesasPorCategoria.totaisCategorias).map(([cat, dados]: any) => (
  <View key={cat} style={styles.categoriaCard}>
    <View style={styles.categoriaHeader}>
      <View
        style={[
          styles.categoriaCor,
          { backgroundColor: categoriasCores[cat as keyof typeof categoriasCores] || "#000" }
        ]}
      />
      <Text style={styles.categoriaTitulo}>
        {cat.toUpperCase()} - R$ {dados.valor.toFixed(2)}
      </Text>
    </View>

    {/* Subcategorias */}
    <View style={styles.subcategoriasBox}>
      {Object.entries(dados.subcategorias).map(([sub, valor]: any) => (
  <View key={sub} style={styles.subItem}>
    <View
      style={[
        styles.subCor,
        { backgroundColor: categoriasCores[sub as keyof typeof categoriasCores] || "#999" }
      ]}
    />
    <Text style={styles.subText}>
      {capitalize(sub)}: R$ {valor.toFixed(2)}
    </Text>
  </View>
))}
    </View>
  </View>
))}
  </View>
)}

    </ScrollView>
  );
};

// Estilos do componente
const styles = StyleSheet.create({
  botaoFiltro1: {
    padding: 10,
    backgroundColor: "#ddd",
    borderRadius: 10,
    flexBasis: "48%",
    alignItems: "center",
    marginVertical: 5,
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

  filtros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 10,
  },

  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 10,
  },

  picker: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ccc',
    marginBottom: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
    color: "#333",
  },
  input1: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    backgroundColor: "#f9f9f9",
  },
  picker1: {
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: "#f9f9f9",
  },
  dateButton: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#f9f9f9",
  },
  dateText: {
    fontSize: 16,
    color: "#333",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 5,
  },
  saveButton: {
    backgroundColor: "#DAA520",
  },
  closeButton: {
    backgroundColor: "#9B683E",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  pickerBox: {
  borderWidth: 1,
  borderColor: "#ccc",
  borderRadius: 10,
  marginBottom: 12,
  paddingHorizontal: 10,
  backgroundColor: "#f9f9f9",
  height: 50, // altura parecida com input
  justifyContent: "center",
},
resumoContainer: {
  marginTop: 25,
  padding: 15,
  backgroundColor: "#fff",
  borderRadius: 12,
  elevation: 4,
  shadowColor: "#000",
  shadowOpacity: 0.1,
  shadowRadius: 6,
},
resumoTitulo: {
  fontSize: 20,
  fontWeight: "bold",
  marginBottom: 10,
  color: "#333",
  textAlign: "center",
},
totalGeral: {
  fontSize: 18,
  fontWeight: "600",
  marginBottom: 15,
  color: "#444",
  textAlign: "center",
},
categoriaCard: {
  marginBottom: 15,
  backgroundColor: "#f9f9f9",
  borderRadius: 10,
  padding: 10,
},
categoriaHeader: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 8,
},
categoriaCor: {
  width: 14,
  height: 14,
  borderRadius: 7,
  marginRight: 8,
},
categoriaTitulo: {
  fontSize: 16,
  fontWeight: "bold",
  color: "#222",
  textTransform: "uppercase", // 🔥 garante sempre maiúsculo
},
subcategoriasBox: {
  marginLeft: 20,
  marginTop: 5,
},
subItem: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 4,
},
subCor: {
  width: 10,
  height: 10,
  borderRadius: 5,
  marginRight: 6,
},
subText: {
  fontSize: 14,
  color: "#555",
},
});

export default TesteGrafico;


