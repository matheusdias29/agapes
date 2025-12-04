import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,ScrollView
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker'; // Importando o DateTimePicker
import { Ionicons } from '@expo/vector-icons'; // Lupa (instale: expo install @expo/vector-icons)
import { Picker } from '@react-native-picker/picker';
import dayjs from 'dayjs'
import { API_BASE } from '../utils/api';


interface Cliente {
  nome: string;
  obs: string;
  telefone: string;
  bairro: string;
  id: string;
}

export default function NovaVendaScreen() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);

  const [produto, setProduto] = useState<string[]>(['']);
  
  const [valor, setValor] = useState('');
  const [titulo, settitulo] = useState('');
  const [number, setnumber] = useState('');
  const [talao, setTalao] = useState('');
  const [numeroParcelas, setNumeroParcelas] = useState('');
  const [vencimento, setVencimento] = useState('');
  const [vencimentoFinal, setVencimentoFinal] = useState<string | null>(null);
  const [valorParcela, setValorParcela] = useState<number | null>(null);
  const [valorEntrada, setValorEntrada] = useState('');
  const [pagoAvista, setPagoAvista] = useState(false);
  const [clientesAgrupados, setClientesAgrupados] = useState<{ [bairro: string]: Cliente[] }>({});
  const [busca, setBusca] = useState('');
  const [bairroFiltro, setBairroFiltro] = useState('');
   const [mostrarClientes, setMostrarClientes] = useState(false);
    const [clientesFiltrados, setClientesFiltrados] = useState<Cliente[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false); // Estado para controlar a exibição do picker de data
  const [desconto, setDesconto] = useState(''); 
  const [todosClientes, setTodosClientes] = useState<Cliente[]>([]);
  const [dataVenda, setDataVenda] = useState<string | null>(null);
const [showDataVendaPicker, setShowDataVendaPicker] = useState(false);
const [adicional, setAdicional] = useState('');

  

  useFocusEffect(
    useCallback(() => {
      carregarClientes();
    }, [])
  );

  
  const atualizarFiltro = (textoBusca: string, bairroSelecionado: string) => {
  const buscaNormalizada = textoBusca.toLowerCase();

  const filtrados = todosClientes.filter((cliente) => {
    const nomeMatch = cliente.nome?.toLowerCase().includes(buscaNormalizada);
    const telefoneMatch = cliente.telefone?.includes(buscaNormalizada);
    const bairroMatch = bairroSelecionado ? cliente.bairro === bairroSelecionado : true;

    return (nomeMatch || telefoneMatch) && bairroMatch;
  });

  setClientesFiltrados(filtrados);
};


  useEffect(() => {
  const valorNumerico = parseFloat(valor);
  const entradaNumerica = parseFloat(valorEntrada);
  const descontoNumerico = parseFloat(desconto);
  const adicionalNumerico = parseFloat(adicional);
  const parcelasNumerico = parseInt(numeroParcelas, 10);

  if (
    !isNaN(valorNumerico) &&
    !isNaN(parcelasNumerico) &&
    parcelasNumerico > 0
  ) {
    const entrada = !isNaN(entradaNumerica) ? entradaNumerica : 0;
    const desc = !isNaN(descontoNumerico) ? descontoNumerico : 0;
    const add = !isNaN(adicionalNumerico) ? adicionalNumerico : 0;

    const totalEfetivo = valorNumerico + add;
    const restante = totalEfetivo - entrada - desc;

    if (restante >= 0) {
      setValorParcela(restante / parcelasNumerico);
    } else {
      setValorParcela(null);
      Alert.alert('Erro', 'O valor de entrada/desconto não pode superar o total (valor + adicional)');
    }
  } else {
    setValorParcela(null);
  }
}, [valor, adicional, valorEntrada, numeroParcelas, desconto]);


  const addProduto = () => {
    setProduto([...produto, '']);
  };
  
  const handleProdutoChange = (index: number, value: string) => {
    setProduto((prevProdutos) => {
      const updatedProdutos = [...prevProdutos];
      updatedProdutos[index] = value;
      return updatedProdutos;
    });
  };
useEffect(() => {
  if (pagoAvista) {
    setValorEntrada('');
    setNumeroParcelas('');
    setVencimentoFinal(null);
    setValorParcela(null);
  }
}, [pagoAvista]);
  useEffect(() => {
    const dia = parseInt(vencimento, 10);
    if (!isNaN(dia) && dia > 0 && dia <= 31) {
      const hoje = new Date();
      const ano = hoje.getFullYear();
      const mesAtual = hoje.getMonth();
      const diaHoje = hoje.getDate();

      if (dia <= diaHoje) {
        Alert.alert(
          'Confirmação',
          `O dia ${dia} já passou este mês. Deseja usar o próximo mês para o vencimento?`,
          [
            {
              text: 'Este mês',
              onPress: () => {
                const data = new Date(ano, mesAtual, dia);
                setVencimentoFinal(data.toISOString().split('T')[0]);
              },
            },
            {
              text: 'Próximo mês',
              onPress: () => {
                const data = new Date(ano, mesAtual + 1, dia);
                setVencimentoFinal(data.toISOString().split('T')[0]);
              },
            },
          ]
        );
      } else {
        const data = new Date(ano, mesAtual, dia);
        setVencimentoFinal(data.toISOString().split('T')[0]);
      }
    } else {
      setVencimentoFinal(null);
    }
  }, [vencimento]);

  const carregarClientes = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/clientes`);
      const data = await response.json();
      const dadosAgrupados = agruparClientesPorBairro(data);
      setClientesAgrupados(dadosAgrupados);
      setClientes(data);
    } catch (error) {
      alert('Erro ao buscar clientes');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const agruparClientesPorBairro = (clientes: Cliente[]) => {
      const agrupados = clientes.reduce((resultado: { [bairro: string]: Cliente[] }, cliente) => {
        const bairro = cliente.bairro || "Sem Bairro";
        if (!resultado[bairro]) {
          resultado[bairro] = [];
        }
        resultado[bairro].push(cliente);
        return resultado;
      }, {});
    
      const bairrosOrdenados = Object.keys(agrupados).sort();
      const resultadoOrdenado: { [bairro: string]: Cliente[] } = {};
      
      bairrosOrdenados.forEach((bairro) => {
        resultadoOrdenado[bairro] = agrupados[bairro].sort((a, b) => a.nome.localeCompare(b.nome));
      });
    
      // ✅ Retorna o objeto agrupado e ordenado
      return resultadoOrdenado;
    };

      const filtrarPorBairro = (bairro: string) => {
            setBairroFiltro(bairro);
            if (bairro === '') {
              setClientesFiltrados(clientes);
            } else {
              const filtrados = clientes.filter(cliente => cliente.bairro === bairro);
              setClientesFiltrados(filtrados);
            }
          };

  const filtrarClientes = (texto: string) => {
      setBusca(texto);
    
      if (texto.trim() === '') {
        setClientesFiltrados(clientes); // Mostrar todos se a busca estiver vazia
        setClientesAgrupados(agruparClientesPorBairro(clientes));
        return;
      }
    
      const filtrados = clientes.filter(cliente =>
    cliente.nome.toLowerCase().includes(texto.toLowerCase())
   
);
    
      // Atualiza tanto os filtrados quanto os agrupados
      setClientesFiltrados(filtrados);
      setClientesAgrupados(agruparClientesPorBairro(filtrados));
    };

  const removerProduto = (index: number) => {
    setProduto((prevProdutos) => prevProdutos.filter((_, i) => i !== index));
  };

  const registrarVenda = async () => {
    if (!clienteSelecionado || !categoriaSelecionada) return;

    try {
      const valorNum = parseFloat(valor) || 0;
      const adicionalNum = parseFloat(adicional) || 0;
      const descontoNum = parseFloat(desconto) || 0;
      const totalAvista = (valorNum + adicionalNum - descontoNum);

      const response = await fetch(`${API_BASE}/registrar-venda`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
  titulo,
  idCliente: clienteSelecionado.id,
  nomeCliente: clienteSelecionado.nome,
  obsCliente: clienteSelecionado.obs,
  categoria: categoriaSelecionada,
  produto,
  valor,
  adicional,           // novo campo enviado
  desconto,           // campo existente
  valorEntrada: pagoAvista ? String(totalAvista) : valorEntrada,
  number,
  talao,
  parcelas: numeroParcelas,
  vencimento: vencimentoFinal,
  proxvencimento: vencimentoFinal,
  valorParcela: pagoAvista ? totalAvista : valorParcela,
  pagoAvista,
  data: dataVenda || new Date().toISOString(),
}),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.mensagem || 'Erro ao registrar venda');

      Alert.alert('Sucesso', 'Venda registrada com sucesso!');
      setClienteSelecionado(null);
      setCategoriaSelecionada(null);
      settitulo('');
      setProduto(['']);
      setValor('');
      setDesconto('');
      setnumber('');
      setTalao('');
      setNumeroParcelas('');
      setVencimento('');
      setVencimentoFinal(null);
      setValorParcela(null);
      setValorEntrada('');
      setPagoAvista(false);
      setDataVenda(null);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao registrar venda');
    }
  };

  const categorias = ['Cama, mesa e banho', 'Roupas', 'Eletrônicos'];

  const handleDateChange = (event: any, selectedDate: Date | undefined) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(false);
    const localDate = new Date(currentDate.getTime() - currentDate.getTimezoneOffset() * 60000);
setVencimentoFinal(localDate.toISOString().split('T')[0]);

  };
const venci = dayjs(vencimentoFinal).format('DD/MM/YYYY')
  // Verificando se clienteSelecionado e categoriaSelecionada não são nulos
  if (clienteSelecionado && categoriaSelecionada) {
    return (
       <ScrollView style={styles.container}>
      <View style={styles.container}>
        <Text style={styles.title}>Cliente: {clienteSelecionado?.nome}</Text>
        <Text style={styles.subtitle}>Categoria: {categoriaSelecionada}</Text>
      
      
      
        <TextInput
          style={styles.input}
          placeholder="Título"
          value={titulo}
          onChangeText={settitulo}
        />
        {produto.map((produto, index) => (

          
  <View key={index} style={styles.produtoContainer}>
    <TextInput
      style={styles.produtoInput}
      placeholder={`Produto ${index + 1}`}
      value={produto}
      onChangeText={(value) => handleProdutoChange(index, value)}
    />
     {index > 0 && ( // Somente exibe o botão de remover para campos adicionais
      <TouchableOpacity onPress={() => removerProduto(index)} style={styles.botaoRemover}>
        <Text style={styles.removerTexto}>X</Text>
      </TouchableOpacity>
    )}
    <TouchableOpacity onPress={addProduto} style={styles.botaoAdicionar}>
      <Text style={styles.botaoTexto}>+</Text>
    </TouchableOpacity>
  </View>
))}
        <TextInput 
  style={styles.input} 
  placeholder="Desconto" 
  value={desconto} 
  onChangeText={setDesconto} 
  keyboardType="numeric" 
/>
        <TextInput style={styles.input} placeholder="Valor total" value={valor} onChangeText={setValor} keyboardType="numeric" />
        <TextInput style={styles.input} placeholder="Adicional" value={adicional} onChangeText={setAdicional} keyboardType="numeric" />
        {!pagoAvista && (
  <>
    <TextInput
      style={styles.input}
      placeholder="Valor de entrada"
      value={valorEntrada}
      onChangeText={setValorEntrada}
      keyboardType="numeric"
    />
    <TextInput
      style={styles.input}
      placeholder="Parcelas"
      value={numeroParcelas}
      onChangeText={setNumeroParcelas}
      keyboardType="numeric"
    />
    
   
    <TouchableOpacity style={styles.input} onPress={() => setShowDataVendaPicker(true)}>
  <Text>{dataVenda ? `Data da venda: ${dayjs(dataVenda).format('DD/MM/YYYY')}` : 'Selecione a data da venda'}</Text>
</TouchableOpacity>
 <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
      <Text>{vencimentoFinal ? `Vencimento: ${venci}` : 'Selecione a data de vencimento'}</Text>
    </TouchableOpacity>
  </>
)}
        <View style={styles.checkboxContainer}>
  <TouchableOpacity
  onPress={() => {
    try {
      setPagoAvista(!pagoAvista);
    } catch (error) {
      console.error("Erro ao alternar pagoAvista:", error);
    }
  }}
  style={styles.checkbox}
>
  <Text style={styles.checkboxText}>{pagoAvista ? '☑' : '☐'} Pago à vista</Text>
</TouchableOpacity>
</View>
        <TextInput style={styles.input} placeholder="Nº" value={number} onChangeText={setnumber} />
        <TextInput style={styles.input} placeholder="Talão" value={talao} onChangeText={setTalao} />
        
       

        {valorParcela !== null && (
          <Text style={styles.parcelaInfo}>Valor de cada parcela: R$ {valorParcela.toFixed(2)}</Text>
        )}

        <TouchableOpacity style={styles.botao} onPress={registrarVenda}>
          <Text style={styles.botaoTexto}>Registrar Venda</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setClienteSelecionado(null);
            setCategoriaSelecionada(null);
          }}
          style={styles.botaoCancelar}
        >
          <Text style={styles.botaoTexto}>Cancelar</Text>
        </TouchableOpacity>

        
        {showDatePicker && (
          <DateTimePicker
            value={new Date()}
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
          
        )}
        {showDataVendaPicker && (
  <DateTimePicker
    value={new Date()}
    mode="date"
    display="default"
    onChange={(event, selectedDate) => {
      setShowDataVendaPicker(false);
      if (selectedDate) {
        const localDate = new Date(selectedDate.getTime() - selectedDate.getTimezoneOffset() * 60000);
        setDataVenda(localDate.toISOString().split('T')[0]);
      }
    }}
  />
)}
      </View>
      </ScrollView>
    );
  }

  // Caso o cliente tenha sido selecionado, mas a categoria não
  if (clienteSelecionado) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Cliente: {clienteSelecionado?.nome}</Text>
        <Text style={styles.subtitle}>Selecione a categoria da venda:</Text>

        {categorias.map((categoria) => (
          <TouchableOpacity
            key={categoria}
            style={[styles.card, categoriaSelecionada === categoria && { backgroundColor: '#d1e7dd' }]}
            onPress={() => setCategoriaSelecionada(categoria)}
          >
            <Text style={styles.nome}>{categoria}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          onPress={() => {
            setClienteSelecionado(null);
            setCategoriaSelecionada(null);
          }}
          style={styles.botaoCancelar}
        >
          <Text style={styles.botaoTexto}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Caso nenhum cliente tenha sido selecionado
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Selecione um Cliente para a nova venda</Text>
      <View style={styles.buscaContainer}>
            <Ionicons name="search" size={20} color="#000" style={{ marginRight: 8 }} />
            <TextInput
              placeholder="Buscar por nome ou Telefone"
              value={busca}
              onChangeText={filtrarClientes}
              style={styles.inputBusca}
            />
          </View>

          <View style={styles.buscaContainer}>
  <Picker
    selectedValue={bairroFiltro}
     onValueChange={(itemValue) => {
    setBairroFiltro(itemValue);
    atualizarFiltro(busca, itemValue);
  }}
    style={{ height: 50, width: '100%' }}
  >
    <Picker.Item label="Todos os Bairros" value="" />
    {Object.keys(clientesAgrupados).map((bairro) => (
      <Picker.Item key={bairro} label={bairro} value={bairro} />
    ))}
  </Picker>
</View>
      {loading ? (
        <ActivityIndicator size="large" color="#007BFF" />
      ) : (
              <FlatList
              data={bairroFiltro ? [bairroFiltro] : Object.keys(clientesAgrupados)}
              keyExtractor={(bairro) => bairro}
              renderItem={({ item: bairro }) => (
                <View style={styles.bairroContainer}>
                  <Text style={styles.bairroTitulo}>{bairro}</Text>
                  {(clientesAgrupados[bairro] || []) .filter(cliente => bairroFiltro === '' || cliente.bairro === bairroFiltro).map((cliente, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.card}
                      onPress={async () => {
                        setClienteSelecionado(cliente);
                      }}
                    >
                      <Text style={styles.nome}>{cliente.nome} - {cliente.obs}</Text>
                      <Text>Telefone: {cliente.telefone}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 20 }}>Nenhum cliente encontrado.</Text>}
            />
         
            )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  subtitle: { fontSize: 18, marginBottom: 10, textAlign: 'center' },
  card: {
    backgroundColor: '#fef6e9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  nome: { fontWeight: 'bold', fontSize: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  parcelaInfo: {
    fontSize: 16,
    marginBottom: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  botao: {
    backgroundColor: '#DAA520',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  inputBusca: {
      flex: 1,
      height: 40,
      
    },
  botaoCancelar: {
    backgroundColor: '#9b683e',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  botaoTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  botaoAdicionar: {
    backgroundColor: '#DAA520',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 5,
  },
  produtoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  bairroContainer: {
      width: '100%',       // Ocupa toda a largura da tela
      paddingHorizontal: 10,
      
      marginBottom: 10,
    },
  produtoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
  },
  buscaContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      borderColor: '#ccc',
      borderWidth: 1,
      borderRadius: 8,
      paddingHorizontal: 10,
      marginBottom: 10,
      width: '90%',
      
      alignSelf: 'center',
      
    },
    bairroTitulo: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 5,
      backgroundColor: '#fdd4e6',   // Destaque para o título do bairro
      padding: 8,
      borderRadius: 5,
    },
  botaoRemover: {
    backgroundColor: '#9b683e',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 5,
  },
  removerTexto: {
    color: '#fff',
    fontWeight: 'bold',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  checkbox: {
    padding: 10,
    marginRight: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  checkboxText: {
    fontSize: 16,
    color: '#333',
  },
  
});
