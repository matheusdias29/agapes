import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker'; // Importando o DateTimePicker

interface Cliente {
  nome: string;
  obs: string;
  telefone: string;
}

export default function NovaVendaScreen() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);

  const [produto, setProduto] = useState('');
  const [valor, setValor] = useState('');
  const [numero, setNumero] = useState('');
  const [talao, setTalao] = useState('');
  const [numeroParcelas, setNumeroParcelas] = useState('');
  const [vencimento, setVencimento] = useState('');
  const [vencimentoFinal, setVencimentoFinal] = useState<string | null>(null);
  const [valorParcela, setValorParcela] = useState<number | null>(null);
  
  const [showDatePicker, setShowDatePicker] = useState(false); // Estado para controlar a exibição do picker de data

  useFocusEffect(
    useCallback(() => {
      carregarClientes();
    }, [])
  );

  useEffect(() => {
    const valorNumerico = parseFloat(valor);
    const parcelasNumerico = parseInt(numeroParcelas, 10);

    if (!isNaN(valorNumerico) && !isNaN(parcelasNumerico) && parcelasNumerico > 0) {
      setValorParcela(valorNumerico / parcelasNumerico);
    } else {
      setValorParcela(null);
    }
  }, [valor, numeroParcelas]);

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
      const response = await fetch('http://192.168.1.106:3000/clientes');
      const data = await response.json();
      setClientes(data);
    } catch (error) {
      alert('Erro ao buscar clientes');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const registrarVenda = async () => {
    if (!clienteSelecionado || !categoriaSelecionada) return;

    try {
      const response = await fetch('http://192.168.1.106:3000/registrar-venda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nomeCliente: clienteSelecionado.nome,
          obsCliente: clienteSelecionado.obs,
          categoria: categoriaSelecionada,
          produto,
          valor,
          numero,
          talao,
          parcelas: numeroParcelas,
          vencimento: vencimentoFinal,
          valorParcela,
          data: new Date().toISOString(),
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.mensagem || 'Erro ao registrar venda');

      Alert.alert('Sucesso', 'Venda registrada com sucesso!');
      setClienteSelecionado(null);
      setCategoriaSelecionada(null);
      setProduto('');
      setValor('');
      setNumero('');
      setTalao('');
      setNumeroParcelas('');
      setVencimento('');
      setVencimentoFinal(null);
      setValorParcela(null);
    } catch (error: any) {
      Alert.alert('Erro', error.message || 'Erro ao registrar venda');
    }
  };

  const categorias = ['Cama, mesa e banho', 'Roupas', 'Eletrônicos'];

  const handleDateChange = (event: any, selectedDate: Date | undefined) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(false);
    setVencimentoFinal(currentDate.toISOString().split('T')[0]);
  };

  // Verificando se clienteSelecionado e categoriaSelecionada não são nulos
  if (clienteSelecionado && categoriaSelecionada) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Cliente: {clienteSelecionado?.nome}</Text>
        <Text style={styles.subtitle}>Categoria: {categoriaSelecionada}</Text>

        <TextInput style={styles.input} placeholder="Produto" value={produto} onChangeText={setProduto} />
        <TextInput style={styles.input} placeholder="Valor total" value={valor} onChangeText={setValor} keyboardType="numeric" />
        <TextInput style={styles.input} placeholder="Nº" value={numero} onChangeText={setNumero} />
        <TextInput style={styles.input} placeholder="Talão" value={talao} onChangeText={setTalao} />
        <TextInput style={styles.input} placeholder="Parcelas" value={numeroParcelas} onChangeText={setNumeroParcelas} keyboardType="numeric" />
        
        {/* Campo para selecionar a data de vencimento */}
        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text>{vencimentoFinal ? `Vencimento: ${vencimentoFinal}` : 'Selecione a data de vencimento'}</Text>
        </TouchableOpacity>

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

        {/* Exibindo o DateTimePicker quando showDatePicker for true */}
        {showDatePicker && (
          <DateTimePicker
            value={new Date()}
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
        )}
      </View>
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
      {loading ? (
        <ActivityIndicator size="large" color="#007BFF" />
      ) : (
        <FlatList
          data={clientes}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => setClienteSelecionado(item)}>
              <Text style={styles.nome}>{item.nome} - {item.obs}</Text>
              <Text>{item.telefone}</Text>
            </TouchableOpacity>
          )}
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
    backgroundColor: '#e6f0ff',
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
    backgroundColor: '#28a745',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  botaoCancelar: {
    backgroundColor: '#dc3545',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  botaoTexto: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
