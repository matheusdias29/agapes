import { ScrollView, View, Text, Dimensions, TouchableOpacity, StyleSheet, Modal, TextInput, Button, Alert, Pressable, FlatList } from 'react-native';
import PieChart from 'react-native-pie-chart';
import React, { useState, useEffect, useMemo } from "react";
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import dayjs from 'dayjs';
import { API_BASE } from '../utils/api';
import { Ionicons } from '@expo/vector-icons';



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
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // Corrigir duplicatas abaixo: usar estado separado para detalhes
  const [detailVisible, setDetailVisible] = useState(false);
  const [categoriaDetalhe, setCategoriaDetalhe] = useState<string | null>(null);
  // Estado para edição de despesa
  const [editVisible, setEditVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [editTitulo, setEditTitulo] = useState('');
  const [editValor, setEditValor] = useState('');
  const [editTipoPagamento, setEditTipoPagamento] = useState('');
  const [editSubcategoria, setEditSubcategoria] = useState('');
  const [editDataDespesa, setEditDataDespesa] = useState<string | null>(null);
  const [showEditDatePicker, setShowEditDatePicker] = useState(false);
  // Filtro por mês
  const mesesNomes = [
    'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
    'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
  ];
  const [selectedMonth, setSelectedMonth] = useState<string>(dayjs().format('YYYY-MM'));
  const [showMonthModal, setShowMonthModal] = useState(false);
  // Removido DateTimePicker de mês
  // const [showMonthPicker, setShowMonthPicker] = useState(false);

  // Remover duplicatas conflitantes
  // const [modalVisible, setModalVisible] = useState(false);
  // const [titulo, setTitulo] = useState('');
  // const [empresa, setEmpresa] = useState('');
  // const [valor, setValor] = useState('');
  // const [tipoPagamento, setTipoPagamento] = useState('dinheiro');
  // const [subcategoria, setSubcategoria] = useState('salario');
  // const [showdataDespesaPicker, setShowdataDespesaPicker] = useState(false);
  // const [dataDespesa, setdataDespesa] = useState<string | null>(null);
  // const [showDatePicker, setShowDatePicker] = useState(false);
  // const [vencimentoFinal, setVencimentoFinal] = useState<string | null>(null);
  // const [loading, setLoading] = useState(true);
  // const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  
type Slice = {
  value: number;
  color: string;
};

type SliceWithLabel = {
  value: number;
  color: string;
  label?: string;
};
// Estado sem label
const [slices, setSlices] = useState<SliceWithLabel[]>([
  { value: 100, color: '#FF0000', label: 'Aluguel' },
  { value: 200, color: '#00FF00', label: 'Luz' },
  { value: 50,  color: '#0000FF', label: 'Água' },
]);

  // Dados filtrados por mês selecionado
  const displayData = useMemo(() => {
    if (!despesasPorCategoria) return null;
    const list = Array.isArray(despesasPorCategoria.despesas) ? despesasPorCategoria.despesas : [];
    const filtered = list.filter((d: any) => {
      const dateStr = d.dataDespesa || d.data || d.createdAt;
      if (!dateStr) return false;
      const ym = dayjs(dateStr).format('YYYY-MM');
      return ym === selectedMonth;
    });
    const totaisCategorias: any = {
      Roupas: { valor: 0, subcategorias: { salario: 0, fornecedores: 0, despesasFixas: 0, extra: 0 } },
      Eletrônicos: { valor: 0, subcategorias: { salario: 0, fornecedores: 0, despesasFixas: 0, extra: 0 } },
      'Cama, mesa e banho': { valor: 0, subcategorias: { salario: 0, fornecedores: 0, despesasFixas: 0, extra: 0 } },
    };
    let totalGeral = 0;
    filtered.forEach((d: any) => {
      const val = parseFloat(d.valor || 0);
      totalGeral += isNaN(val) ? 0 : val;
      const cat = d.categoria;
      const sub = d.subcategoria;
      if (totaisCategorias[cat]) {
        totaisCategorias[cat].valor += isNaN(val) ? 0 : val;
        if (typeof totaisCategorias[cat].subcategorias[sub] === 'number') {
          totaisCategorias[cat].subcategorias[sub] += isNaN(val) ? 0 : val;
        }
      }
    });
    return { totalGeral, totaisCategorias, despesas: filtered };
  }, [despesasPorCategoria, selectedMonth]);


  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(`${API_BASE}/despesas`);
        const result = await response.json();
        console.log('Dados recebidos:', result);
        setDespesasPorCategoria(result);
        setLoading(false);
      } catch (error) {
        console.error('Erro ao obter dados:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, []);


  useEffect(() => {
    if (!displayData) return;

    const resultado = categoriaSelecionada === "todos"
      ? calcularPorcentagens1("todos")
      : calcularPorcentagensSubcategorias(categoriaSelecionada);

    setSlices(resultado);
  }, [categoriaSelecionada, displayData]);
  // Tipando explicitamente o tipo de subcategorias como um objeto com valores numéricos
 

  // Função para calcular as porcentagens das subcategorias ou categorias principais
  // Função para calcular as porcentagens das categorias principais e subcategorias


// Função para calcular as porcentagens das categorias principais (sem subcategorias)

// Função que calcula categorias principais e RETORNA os arrays
const calcularPorcentagens1 = (categoria: string) => {
  const slicesTemp: { value: number; color: string; label: string }[] = [];

  if (categoria === "todos" && displayData) {
    const totais = displayData.totaisCategorias || {};
    for (const key in totais) {
      const categoriaData = (totais as any)[key];
      if (categoriaData) {
        const valor = Number(categoriaData.valor) || 0;
        slicesTemp.push({
          value: valor,
          color: categoriasCores[key as keyof typeof categoriasCores] || '#000',
          label: key,
        });
      }
    }
  }

  return slicesTemp;
};


// Função que calcula subcategorias e RETORNA os arrays
const calcularPorcentagensSubcategorias = (categoria: string) => {
  const slicesTemp: { value: number; color: string; label: string }[] = [];

  if (categoria !== "todos" && displayData) {
    const categoriaData = displayData.totaisCategorias?.[categoria];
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
        headers: { 'Content-Type': 'application/json' },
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

// Modal de detalhes por categoria
const openDetalhe = (cat: string) => {
  setCategoriaDetalhe(cat);
  setDetailVisible(true);
};
const closeDetalhe = () => {
  setDetailVisible(false);
  setCategoriaDetalhe(null);
};

  // Abrir modal de edição ao tocar em uma despesa
  const openEdit = (item: any) => {
    setEditingItem(item);
    setEditTitulo(item.titulo || '');
    setEditValor(String(item.valor ?? ''));
    setEditTipoPagamento(item.tipoPagamento || 'Sem pagamento');
    setEditSubcategoria(item.subcategoria || '');
    setEditDataDespesa(item.dataDespesa || item.data || null);
    setEditVisible(true);
  };

  const handleDeleteDespesa = async () => {
    if (!editingItem) return;
    Alert.alert(
      'Excluir despesa',
      'Tem certeza que deseja excluir esta despesa?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir', style: 'destructive', onPress: async () => {
            try {
              if (editingItem.id) {
                const response = await fetch(`${API_BASE}/despesas/${editingItem.id}`, { method: 'DELETE' });
                const result = await response.json();
                if (!response.ok) {
                  console.log('Falha ao excluir despesa por id:', result);
                }
              } else {
                console.log('Despesa sem id; exclusão apenas local no estado.');
              }
              // Atualizar estado removendo a despesa
              setDespesasPorCategoria((prev: any) => {
                if (!prev) return prev;
                const novas = [...(prev.despesas || [])];
                let idx = -1;
                if (editingItem.id) {
                  idx = novas.findIndex(d => d.id === editingItem.id);
                }
                if (idx === -1) {
                  idx = novas.findIndex(d =>
                    (d.titulo || '') === (editingItem.titulo || '') &&
                    (d.subcategoria || '') === (editingItem.subcategoria || '') &&
                    (d.categoria || '') === (editingItem.categoria || '') &&
                    (String(d.valor) || '') === (String(editingItem.valor) || '') &&
                    (d.tipoPagamento || '') === (editingItem.tipoPagamento || '') &&
                    (d.dataDespesa || d.data || null) === (editingItem.dataDespesa || editingItem.data || null)
                  );
                }
                if (idx !== -1) {
                  novas.splice(idx, 1);
                }
                return { ...prev, despesas: novas };
              });
            } catch (error) {
              console.error('Erro ao excluir a despesa:', error);
            } finally {
              setEditVisible(false);
              setEditingItem(null);
            }
          }
        }
      ]
    );
  };
  const handleUpdateDespesa = async () => {
    if (!editingItem) return;
    const update = {
      titulo: editTitulo,
      valor: parseFloat(editValor || '0'),
      tipoPagamento: editTipoPagamento,
      subcategoria: editSubcategoria,
      dataDespesa: editDataDespesa,
    };

    try {
      if (editingItem.id) {
        const response = await fetch(`${API_BASE}/despesas/${editingItem.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(update),
        });
        const result = await response.json();
        if (!response.ok) {
          console.log('Falha ao atualizar despesa por id:', result);
        }
      } else {
        console.log('Despesa sem id; atualização apenas local no estado.');
      }

      // Atualizar estado local
      setDespesasPorCategoria((prev: any) => {
        if (!prev) return prev;
        const novas = [...(prev.despesas || [])];
        let idx = -1;
        if (editingItem.id) {
          idx = novas.findIndex(d => d.id === editingItem.id);
        }
        if (idx === -1) {
          idx = novas.findIndex(d =>
            (d.titulo || '') === (editingItem.titulo || '') &&
            (d.subcategoria || '') === (editingItem.subcategoria || '') &&
            (d.categoria || '') === (editingItem.categoria || '') &&
            (String(d.valor) || '') === (String(editingItem.valor) || '') &&
            (d.tipoPagamento || '') === (editingItem.tipoPagamento || '') &&
            (d.dataDespesa || d.data || null) === (editingItem.dataDespesa || editingItem.data || null)
          );
        }
        if (idx !== -1) {
          novas[idx] = { ...novas[idx], ...update };
        }
        return { ...prev, despesas: novas };
      });
    } catch (error) {
      console.error('Erro ao atualizar a despesa:', error);
    } finally {
      setEditVisible(false);
      setEditingItem(null);
    }
  };

  return (
    <>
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

      <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 10, textAlign: "center" }}>Despesas</Text>

      {/* Botão central para abrir popup de meses (apenas nomes) */}
      <View style={{ alignItems: 'center', marginBottom: 10 }}>
        <TouchableOpacity style={styles.monthButton} onPress={() => setShowMonthModal(true)}>
          <Text style={styles.monthButtonText}>{dayjs(selectedMonth + '-01').format('MMMM')}</Text>
          <Ionicons name={'chevron-down'} size={18} color="#333" />
        </TouchableOpacity>
      </View>

      <Modal visible={showMonthModal} animationType="fade" transparent onRequestClose={() => setShowMonthModal(false)}>
        <Pressable style={styles.monthModalOverlay} onPress={() => setShowMonthModal(false)}>
          <Pressable style={styles.monthModalCard} onPress={() => {}}>
            <FlatList
              data={mesesNomes.map((nome, idx) => ({ nome, idx }))}
              keyExtractor={(item) => String(item.idx)}
              numColumns={3}
              columnWrapperStyle={{ justifyContent: 'space-between', marginBottom: 12 }}
              renderItem={({ item }) => {
                const mm = String(item.idx + 1).padStart(2, '0');
                const ativo = selectedMonth.endsWith(`-${mm}`);
                return (
                  <TouchableOpacity
                    style={[styles.mesItem, ativo && styles.mesItemAtivo]}
                    onPress={() => { setSelectedMonth(selectedMonth.slice(0, 4) + '-' + mm); setShowMonthModal(false); }}
                  >
                    <Text style={[styles.mesItemText, ativo && styles.mesItemTextAtivo]}>{item.nome}</Text>
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <View style={{ alignItems: 'center' }}>
        {(() => {
          const totalSeries = slices.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
          if (totalSeries > 0) {
            return (
              <PieChart
                widthAndHeight={220}
                series={slices.map(({ value, color }) => ({ value, color }))}
              />
            );
          }
          return (
            <View style={styles.semDadosChart}>
              <Ionicons name="pie-chart-outline" size={40} color="#999" />
              <Text style={styles.semDadosText}>Sem dados para {dayjs(selectedMonth + '-01').format('MMMM/YYYY')}</Text>
            </View>
          );
        })()}
      </View>

      <View style={{ marginTop: 20 }}>
        {(() => {
          const totalSeries = slices.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
          if (totalSeries <= 0) return null;
          return (
            <>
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
                    {slice.label}: {((Number(slice.value) / totalSeries) * 100).toFixed(1)}%
                  </Text>
                </View>
              ))}
            </>
          );
        })()}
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
{categoriaSelecionada === "todos" && displayData && (
  <View style={styles.resumoContainer}>
    <Text style={styles.resumoTitulo}>Resumo Geral</Text>
    <Text style={styles.totalGeral}>Total Geral: R$ {displayData.totalGeral.toFixed(2)}</Text>

    {Object.entries(displayData.totaisCategorias).map(([cat, dados]: any) => (
  <View key={cat} style={styles.categoriaCard}>
    <View style={styles.categoriaHeader}>
      <View
        style={[
          styles.categoriaCor,
          { backgroundColor: categoriasCores[cat as keyof typeof categoriasCores] || "#000" }
        ]}
      />
      <Text style={styles.categoriaTitulo}>
        {cat.toUpperCase()} - R$ {Number(dados.valor || 0).toFixed(2)}
      </Text>
      <TouchableOpacity style={styles.expandIcon} onPress={() => openDetalhe(cat)}>
        <Ionicons name={'chevron-forward'} size={22} color="#555" />
      </TouchableOpacity>
    </View>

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
      {capitalize(sub)}: R$ {Number(valor || 0).toFixed(2)}
    </Text>
  </View>
))}
    </View>
  </View>
))}
  </View>
)}

    </ScrollView>

    {/* Tela de detalhes (Modal) */}
    <Modal visible={detailVisible} animationType="slide" onRequestClose={closeDetalhe}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{(categoriaDetalhe || '').toUpperCase()}</Text>
          <TouchableOpacity onPress={closeDetalhe} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.despesasLista}>
          {(displayData?.despesas || [])
            .filter((d: any) => !categoriaDetalhe || d.categoria === categoriaDetalhe)
            .map((d: any, idx: number) => (
              <TouchableOpacity key={d.id ? `det-${d.id}` : `det-${idx}-${d.titulo}`} style={styles.despesaItem} onPress={() => openEdit(d)}>
                <View style={[styles.subCor, { backgroundColor: categoriasCores[d.subcategoria as keyof typeof categoriasCores] || '#888' }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.despesaTitulo}>{d.titulo}</Text>
                  <Text style={styles.despesaMeta}>
                    {capitalize(d.subcategoria)} • {d.tipoPagamento || 'Sem pagamento'} • {d.dataDespesa ? dayjs(d.dataDespesa).format('DD/MM/YYYY') : (d.data ? dayjs(d.data).format('DD/MM/YYYY') : (d.createdAt ? dayjs(d.createdAt).format('DD/MM/YYYY') : 'Sem data'))}
                  </Text>
                </View>
                <Text style={styles.despesaValor}>R$ {Number(d.valor || 0).toFixed(2)}</Text>
              </TouchableOpacity>
            ))}
        </View>
      </View>
    </Modal>

    {/* Modal de edição */}
    {editVisible && (
      <Modal visible={editVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Despesa</Text>
              <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity onPress={() => handleDeleteDespesa()} style={styles.closeBtn}>
                  <Ionicons name="trash" size={22} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setEditVisible(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            <TextInput
              placeholder="Título"
              value={editTitulo}
              onChangeText={setEditTitulo}
              style={styles.input1}
            />
            <TextInput
              placeholder="Valor"
              value={editValor}
              onChangeText={setEditValor}
              keyboardType="numeric"
              style={styles.input1}
            />
            <Picker
              selectedValue={editTipoPagamento}
              onValueChange={setEditTipoPagamento}
              style={styles.pickerBox}
            >
              <Picker.Item label="Selecione a Forma de Pagamento" value="Sem pagamento" />
              <Picker.Item label="Cheque" value="cheque" />
              <Picker.Item label="Pix" value="pix" />
              <Picker.Item label="Cartão" value="cartao" />
            </Picker>
            <Picker
              selectedValue={editSubcategoria}
              onValueChange={setEditSubcategoria}
              style={styles.pickerBox}
            >
              <Picker.Item label="Selecione uma Categoria" value="sem categoria" />
              <Picker.Item label="Salário" value="salario" />
              <Picker.Item label="Fornecedores" value="fornecedores" />
              <Picker.Item label="Despesas Fixas" value="despesasFixas" />
              <Picker.Item label="Extra" value="extra" />
            </Picker>

            <TouchableOpacity style={styles.dateButton} onPress={() => setShowEditDatePicker(true)}>
              <Text style={styles.dateText}>
                {editDataDespesa ? `Data: ${dayjs(editDataDespesa).format('DD/MM/YYYY')}` : 'Selecione a data'}
              </Text>
            </TouchableOpacity>
            {showEditDatePicker && (
              <DateTimePicker
                value={new Date()}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowEditDatePicker(false);
                  if (selectedDate) {
                    const localDate = new Date(selectedDate.getTime() - selectedDate.getTimezoneOffset() * 60000);
                    setEditDataDespesa(localDate.toISOString().split('T')[0]);
                  }
                }}
              />
            )}

            <View style={styles.buttonRow}>
              <TouchableOpacity style={[styles.modalButton, styles.saveButton]} onPress={handleUpdateDespesa}>
                <Text style={styles.buttonText}>Salvar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.closeButton]} onPress={() => setEditVisible(false)}>
                <Text style={styles.buttonText}>Fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    )}

    </>
  );
};

export default TesteGrafico;

// Estilos do componente
const styles = StyleSheet.create({
  // Filtros por categoria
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

  // Seletor de mês (botão)
  monthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    backgroundColor: '#fafafa',
    gap: 6,
  },
  monthButtonText: {
    fontSize: 16,
    color: '#333',
    textTransform: 'capitalize',
    marginRight: 6,
  },

  // Estruturas auxiliares
  mesSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 10,
  },
  mesSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  mesLabel: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },

  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 10,
  },
  input1: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#fff',
  },

  picker: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ccc',
    marginBottom: 20,
  },
  pickerBox: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginBottom: 10,
    backgroundColor: '#fff',
  },

  // Modal de meses
  monthModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  monthModalCard: {
    alignSelf: 'stretch',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  mesesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  mesChipLarge: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#eee',
    marginHorizontal: 6,
    marginVertical: 6,
  },
  mesChipLargeAtivo: {
    backgroundColor: '#1976d2',
  },
  mesChipLargeText: {
    color: '#333',
    fontSize: 16,
  },
  mesChipLargeTextAtivo: {
    color: '#fff',
    fontWeight: '600',
  },
  mesItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 6,
    borderRadius: 16,
    backgroundColor: '#eee',
  },
  mesItemAtivo: {
    backgroundColor: '#1976d2',
  },
  mesItemText: {
    color: '#333',
    fontSize: 16,
    textTransform: 'capitalize',
  },
  mesItemTextAtivo: {
    color: '#fff',
    fontWeight: '600',
  },

  // Sem dados para gráfico
  semDadosChart: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  semDadosText: {
    color: '#666',
    fontSize: 14,
  },

  // Modal genérico (Adicionar / Editar)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalContainer: {
    alignSelf: 'stretch',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#eee',
  },

  // Inputs e botões
  dateButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  dateText: {
    color: '#333',
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButton: {
    backgroundColor: '#1976d2',
  },
  closeButton: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  // Resumo geral
  resumoContainer: {
    marginTop: 20,
    gap: 10,
  },
  resumoTitulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  totalGeral: {
    fontSize: 16,
    color: '#333',
    marginBottom: 10,
  },

  // Cards de categoria e subcategorias
  categoriaCard: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  categoriaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoriaCor: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
    backgroundColor: '#888',
  },
  categoriaTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  expandIcon: {
    padding: 8,
  },
  subcategoriasBox: {
    marginTop: 8,
    gap: 6,
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  subCor: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
    backgroundColor: '#888',
  },
  subText: {
    color: '#555',
    fontSize: 14,
  },

  // Lista de despesas no detalhe e no editor
  despesasLista: {
    marginTop: 12,
  },
  despesaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  despesaTitulo: {
    fontSize: 15,
    color: '#333',
  },
  despesaMeta: {
    fontSize: 12,
    color: '#777',
  },
  despesaValor: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
});


