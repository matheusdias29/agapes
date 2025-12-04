import {
    View,
    Text,
    StyleSheet,
    TextInput,
    Image,
    TouchableOpacity,
    Alert,
    FlatList,
    ActivityIndicator,
  } from 'react-native';
  import { Picker } from '@react-native-picker/picker';
  import React, { useState, useEffect } from 'react';
  import { Ionicons } from '@expo/vector-icons'; // Lupa (instale: expo install @expo/vector-icons)
  import {
    KeyboardAvoidingView,
    ScrollView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard,
  } from 'react-native';
  import { API_BASE } from '../utils/api';
  import Modal from 'react-native-modal';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
  
  interface Cliente {
    id: string;
    nome: string;
    obs: string,
    telefone: string;
    bairro: string;
    endereço: string;
    indicadorId?: string;
  }
  
  export default function Clientes() {
    const [nome, setNome] = useState('');
    const [obs, setobs] = useState('');
    const [telefone, setTelefone] = useState('');
    const [bairro, setBairro] = useState('');
    const [endereço, setendereço] = useState('');
    const [editandoIndex, setEditandoIndex] = useState<number | null>(null);
    const [clientesAgrupados, setClientesAgrupados] = useState<{ [bairro: string]: Cliente[] }>({});
    const [idEdicao, setIdEdicao] = useState<string | null>(null);

  
    const [mostrarClientes, setMostrarClientes] = useState(false);
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [clientesFiltrados, setClientesFiltrados] = useState<Cliente[]>([]);
    const [loading, setLoading] = useState(false);
    const [busca, setBusca] = useState('');
    const [bairroFiltro, setBairroFiltro] = useState('');


    const [mostrarPopupIndicadores, setMostrarPopupIndicadores] = useState(false);
    const [indicadorId, setIndicadorId] = useState<string | null>(null);
    const [nomeIndicador, setNomeIndicador] = useState('');
    const [buscaIndicador, setBuscaIndicador] = useState('');
    const [clientesFiltradosIndicador, setClientesFiltradosIndicador] = useState<Cliente[]>([]);
    const [clientesAgrupadosIndicador, setClientesAgrupadosIndicador] = useState<{ [bairro: string]: Cliente[] }>({});

    const [todosClientesIndicador, setTodosClientesIndicador] = useState<Cliente[]>([]);
    const [bairroFiltroIndicador, setBairroFiltroIndicador] = useState('');
    const [todosClientes, setTodosClientes] = useState<Cliente[]>([]);

    const [modalRenomearVisivel, setModalRenomearVisivel] = useState(false);
const [nomeArquivo, setNomeArquivo] = useState('cliente');
const [clienteSelecionadoParaPDF, setClienteSelecionadoParaPDF] = useState<Cliente | null>(null);

    const filtrarPorBairro = (bairro: string) => {
      setBairroFiltro(bairro);
      if (bairro === '') {
        setClientesFiltrados(clientes);
      } else {
        const filtrados = clientes.filter(cliente => cliente.bairro === bairro);
        setClientesFiltrados(filtrados);
      }
    };
  
    const handleSalvarCliente = async () => {
  if (!nome || !telefone || !bairro || !endereço) {
    Alert.alert('Erro', 'Por favor, preencha todos os campos.');
    return;
  }

 

  const cliente = { nome, obs, telefone, bairro, endereço, indicadorId: indicadorId || null };

  try {
    if (editandoIndex !== null && idEdicao) {
      // ✅ Envia o ID para o backend
      const response = await fetch(`${API_BASE}/atualizar-cliente`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...cliente, id: idEdicao }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.mensagem || 'Erro ao atualizar');

      alert(data.mensagem);
      setEditandoIndex(null);
      setIdEdicao(null); // Limpa o id após edição
    } else {
      const response = await fetch(`${API_BASE}/save-cliente`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cliente),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.mensagem || 'Erro ao salvar');

      alert(data.mensagem);
    }

    setNome('');
    setobs('');
    setTelefone('');
    setBairro('');
    setendereço('');
    buscarClientes();
    setIndicadorId(null);
    setNomeIndicador('');
  } catch (error) {
    console.error('Erro ao enviar dados:', error);
  }
};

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

const carregarClientesIndicador = async () => {
  try {
    const response = await fetch(`${API_BASE}/clientes`);
    const data: Cliente[] = await response.json();

    setTodosClientesIndicador(data);
    setClientesFiltradosIndicador(data);
    const agrupados = agruparClientesPorBairro(data);
    setClientesAgrupadosIndicador(agrupados);
    setBairroFiltroIndicador('');
    setBuscaIndicador('');
  } catch (error) {
    console.error('Erro ao carregar clientes:', error);
    alert('Erro ao carregar clientes');
  }
};

const filtrarClientesIndicador = (texto: string) => {
  setBuscaIndicador(texto);
  const base = todosClientesIndicador;

  const filtrados = base.filter((cliente) =>
    cliente.nome.toLowerCase().includes(texto.toLowerCase())
  );

  setClientesFiltradosIndicador(filtrados);
  setClientesAgrupadosIndicador(agruparClientesPorBairro(filtrados));
};


const filtrarPorBairroIndicador = (bairro: string) => {
  setBairroFiltroIndicador(bairro);

  if (bairro === '') {
    setClientesFiltradosIndicador(todosClientesIndicador);
    setClientesAgrupadosIndicador(agruparClientesPorBairro(todosClientesIndicador));
  } else {
    const filtrados = todosClientesIndicador.filter(cliente => cliente.bairro === bairro);
    setClientesFiltradosIndicador(filtrados);
    setClientesAgrupadosIndicador(agruparClientesPorBairro(filtrados));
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
  
    {editandoIndex !== null && (
      <TouchableOpacity
        style={[styles.botao1, { backgroundColor: '#dc3545' }]}
        onPress={() => {
          setEditandoIndex(null);
          setNome('');
          setobs('');
          setTelefone('');
          setBairro('');
          setendereço('');
        }}
      >
        <Text style={styles.textoBotao}>Voltar</Text>
      </TouchableOpacity>
    )}
  
    const buscarClientes = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE}/clientes`);
        const data: Cliente[] = await response.json();
    
        // Use a função de agrupamento corretamente
        const dadosAgrupados = agruparClientesPorBairro(data);
    
        // Atualiza o estado com o objeto agrupado
        setClientesAgrupados(dadosAgrupados);
        setClientes(data);
        setClientesFiltrados(data);
        setMostrarClientes(true);
      } catch (error) {
        console.error('Erro ao buscar clientes:', error);
        alert('Erro ao buscar clientes');
      } finally {
        setLoading(false);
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
  
    const preencherFormulario = (cliente: Cliente, index: number) => {
  setNome(cliente.nome);
  setobs(cliente.obs);
  setTelefone(cliente.telefone);
  setBairro(cliente.bairro);
  setendereço(cliente.endereço);
  setEditandoIndex(index);
  setIdEdicao(cliente.id);
  setMostrarClientes(false);

  const clienteIndicador = clientes.find(c => c.id === cliente.indicadorId);
  if (clienteIndicador) {
    setIndicadorId(clienteIndicador.id);
    setNomeIndicador(clienteIndicador.nome);
  } else {
    setIndicadorId(null);
    setNomeIndicador('');
  }
};

const gerarPDFClienteUnico = async (cliente: Cliente, nomeArquivoFinal: string) => {
  const indicadorNome = (clientes.find(c => c.id === cliente.indicadorId)?.nome) || '-';
  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; background: #f8fafc; color: #111827; }
          .card { background: #ffffff; border-radius: 12px; box-shadow: 0 6px 20px rgba(0,0,0,0.08); padding: 24px; max-width: 800px; margin: 0 auto; }
          .title { font-size: 24px; margin: 0 0 16px; color: #0f172a; }
          .subtitle { font-size: 14px; color: #64748b; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; }
          thead th { background: #f1f5f9; color: #0f172a; text-align: left; padding: 12px; font-size: 14px; border-bottom: 1px solid #e2e8f0; }
          tbody td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
          tbody tr:nth-child(odd) { background: #fafafa; }
          .label { font-weight: bold; color: #334155; width: 220px; }
          .value { color: #111827; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1 class="title">Ficha do Cliente</h1>
          <div class="subtitle">Gerado em ${new Date().toLocaleString('pt-BR')}</div>
          <table>
            <thead>
              <tr>
                <th>Campo</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="label">Nome</td>
                <td class="value">${cliente.nome}</td>
              </tr>
              ${cliente.obs ? `
              <tr>
                <td class="label">Observação</td>
                <td class="value">${cliente.obs}</td>
              </tr>` : ''}
              <tr>
                <td class="label">Telefone</td>
                <td class="value">${cliente.telefone}</td>
              </tr>
              <tr>
                <td class="label">Bairro</td>
                <td class="value">${cliente.bairro}</td>
              </tr>
              <tr>
                <td class="label">Endereço</td>
                <td class="value">${cliente.endereço}</td>
              </tr>
              ${cliente.indicadorId ? `
              <tr>
                <td class="label">Indicador</td>
                <td class="value">${indicadorNome}</td>
              </tr>` : ''}
            </tbody>
          </table>
        </div>
      </body>
    </html>
  `;
  try {
    const { uri } = await Print.printToFileAsync({ html });
    const novoCaminho = `${FileSystem.documentDirectory}${nomeArquivoFinal}.pdf`;
    await FileSystem.moveAsync({ from: uri, to: novoCaminho });
    await Sharing.shareAsync(novoCaminho);
  } catch (error) {
    console.error('Erro ao gerar ou compartilhar PDF:', error);
    alert('Erro ao gerar ou compartilhar o PDF.');
  }
};
  
    const handleExcluirCliente = async (id: string) => {
  try {
    const response = await fetch(`${API_BASE}/excluir-cliente?idCliente=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.mensagem || 'Erro ao excluir');
    }

    alert(data.mensagem);
    buscarClientes(); // Atualiza lista após exclusão

  } catch (error: any) {
    console.error('Erro ao excluir cliente:', error);
    alert(error.message || 'Erro ao excluir cliente');
  }
};
  
    if (mostrarClientes) {
      return (
        <View style={styles.container}>
          
          <Text style={styles.title}>Clientes Salvos</Text>
  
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
  {modalRenomearVisivel && (
  <Modal
    isVisible={modalRenomearVisivel}
    onBackdropPress={() => setModalRenomearVisivel(false)}
    animationIn="slideInUp"
    animationOut="slideOutDown"
    useNativeDriver
    backdropOpacity={0.5}
  >
    <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 10 }}>
      <Text style={{ marginBottom: 10, fontWeight: 'bold' }}>Nome do arquivo PDF:</Text>
      <TextInput
        value={nomeArquivo}
        onChangeText={setNomeArquivo}
        placeholder="Ex: cliente-joao"
        style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 8 }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20 }}>
        <TouchableOpacity
          onPress={() => setModalRenomearVisivel(false)}
          style={{ marginRight: 10, marginTop: 8 }}
        >
          <Text style={{ color: 'red' }}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            if (!clienteSelecionadoParaPDF) return;
            await gerarPDFClienteUnico(
              clienteSelecionadoParaPDF,
              nomeArquivo.trim() || 'cliente'
            );
            setModalRenomearVisivel(false);
            setNomeArquivo('cliente');
            setClienteSelecionadoParaPDF(null);
          }}
          style={{ backgroundColor: 'green', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 5 }}
        >
          <Text style={{ color: '#fff' }}>Confirmar</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
)}
</View>
  
          {loading ? (
  <ActivityIndicator size="large" color="#0000ff" />
) : (
  <>
    <Text style={{ fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 }}>
  Total de clientes: <Text style={{ color: '#DAA520' }}>{clientesFiltrados.length}</Text>
</Text>
    <FlatList
      data={bairroFiltro ? [bairroFiltro] : Object.keys(clientesAgrupados)}
      keyExtractor={(bairro) => bairro}
      renderItem={({ item: bairro }) => (
        <View style={styles.bairroContainer}>
          <Text style={styles.bairroTitulo}>{bairro}</Text>
          {(clientesAgrupados[bairro] || [])
  .filter(cliente => bairroFiltro === '' || cliente.bairro === bairroFiltro)
  .map((cliente, index) => {
    const indicador = clientes.find(c => c.id === cliente.indicadorId);

    return (
      <View key={index} style={styles.card}>
        <Text style={styles.nome}>{cliente.nome} - {cliente.obs}</Text>
        
        <TouchableOpacity
          onPress={() => {
            setClienteSelecionadoParaPDF(cliente);
            setNomeArquivo((cliente.nome || 'cliente').toLowerCase().replace(/\s+/g, '-'));
            setModalRenomearVisivel(true);
          }}
          style={{ position: 'absolute', right: 10, top: 10 }}
          accessibilityLabel="Compartilhar cliente"
        >
          <Ionicons name="paper-plane-outline" size={22} color="#DAA520" />
        </TouchableOpacity>
        
        {indicador && (
          <Text >
            Indicado por: {indicador.nome}
          </Text>
        )}

        <Text>Telefone: {cliente.telefone}</Text>
        <Text>Bairro: {cliente.bairro}</Text>
        <Text>Endereço: {cliente.endereço}</Text>

        <TouchableOpacity onPress={() => preencherFormulario(cliente, index)}>
          <Text style={styles.botaoEditar}>Editar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            Alert.alert(
              'Confirmar Exclusão',
              `Tem certeza que deseja excluir o cliente ${cliente.nome}?`,
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Excluir',
                  style: 'destructive',
                  onPress: () => handleExcluirCliente(cliente.id),
                },
              ]
            );
          }}
        >
          <Text style={styles.botaoExcluir}>Excluir</Text>
        </TouchableOpacity>
      </View>
    );
  })}

        </View>
      )}
    />
  </>
)}
  
          <TouchableOpacity
            onPress={() => setMostrarClientes(false)}
            style={[styles.botao, { marginTop: 20 }]}
          >
            <Text style={styles.textoBotao}>Voltar</Text>
          </TouchableOpacity>
        </View>
      );
    }
  
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={100} // ajuste se necessário
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.container}>
              <Text style={styles.title}>Cadastro de Cliente</Text>
    
              <TextInput style={styles.input} placeholder="Nome" value={nome} onChangeText={setNome} />
             
             
             {mostrarPopupIndicadores && (
  <View style={styles.popup}>
    <Text style={styles.popupTitulo}>Selecione um cliente indicador</Text>

    {/* 🔍 Campo de busca */}
    <View style={styles.buscaContainer}>
      <Ionicons name="search" size={20} color="#000" style={{ marginRight: 8 }} />
      <TextInput
        placeholder="Buscar cliente"
        value={buscaIndicador}
        onChangeText={filtrarClientesIndicador}
        style={styles.inputBusca}
      />
    </View>

    {/* 📍 Filtro por bairro */}
    <View style={styles.buscaContainer}>
      <Picker
        selectedValue={bairroFiltroIndicador}
        onValueChange={filtrarPorBairroIndicador}
        style={{ height: 50, width: '100%' }}
      >
        <Picker.Item label="Todos os Bairros" value="" />
        {Object.keys(agruparClientesPorBairro(todosClientesIndicador)).map((bairro) => (
          <Picker.Item key={bairro} label={bairro} value={bairro} />
        ))}
      </Picker>
    </View>

    {/* 📋 Lista de clientes agrupados */}
    <ScrollView style={{ maxHeight: 400 }}>
      {Object.keys(clientesAgrupadosIndicador).map((bairro) => (
        <View key={bairro}>
          <Text style={styles.bairroTitulo}>{bairro}</Text>
          {clientesAgrupadosIndicador[bairro].map((cliente) => (
            <TouchableOpacity
              key={cliente.id}
              style={styles.card}
              onPress={() => {
                setIndicadorId(cliente.id);
                setNomeIndicador(cliente.nome);
                setMostrarPopupIndicadores(false);
              }}
            >
              <Text>{cliente.nome}</Text>
              <Text style={{ fontSize: 12, color: '#666' }}>{cliente.telefone}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </ScrollView>

    <TouchableOpacity onPress={() => setMostrarPopupIndicadores(false)} style={styles.botao1}>
      <Text style={styles.textoBotao}>Cancelar</Text>
    </TouchableOpacity>
  </View>
)}



   <TouchableOpacity
  style={[styles.input, { padding: 10, backgroundColor: '#eee' }]}
  onPress={() => {
    carregarClientesIndicador();
    setMostrarPopupIndicadores(true);
  }}
>
  <Text>{nomeIndicador ? `Indicado por: ${nomeIndicador}` : 'Selecionar Indicação (opcional)'}</Text>
</TouchableOpacity>
              <TextInput style={styles.input} placeholder="observação (opcinal)" value={obs} onChangeText={setobs} />
              <TextInput style={styles.input} placeholder="Telefone" value={telefone} onChangeText={setTelefone} />
    
              <View style={styles.input}>
                <Picker selectedValue={bairro} onValueChange={(itemValue) => setBairro(itemValue)}>
                <Picker.Item label="Selecione um bairro" value="" />
                <Picker.Item label="Gestão" value="Gestão" />
                  <Picker.Item label="pendente" value="pendente" />
                  <Picker.Item label="3F" value="3F" />
                  <Picker.Item label="Alto do floresta" value="Alto do floresta" />
                  <Picker.Item label="Alto do floresta (PR)" value="Alto do floresta (PR)" />
                  <Picker.Item label="Alto do Catete" value="Alto do Catete" />
                  <Picker.Item label="Alto do Mozer" value="Alto do Mozer" />
                  <Picker.Item label="Amparo" value="Amparo" />
                  <Picker.Item label="Aprazível" value="Aprazível" />
                  <Picker.Item label="Área Rural de Nova Friburgo" value="Área Rural de Nova Friburgo" />
                  <Picker.Item label="Baixada de Salinas" value="Baixada de Salinas" />
                  <Picker.Item label="Barracão dos Mendes" value="Barracão dos Mendes" />
                  <Picker.Item label="Bela Vista" value="Bela Vista" />
                  <Picker.Item label="Benfica" value="Benfica" />
                  <Picker.Item label="Boa Esperança" value="Boa Esperança" />
                  <Picker.Item label="Braunes" value="Braunes" />
                  <Picker.Item label="Caledônia" value="Caledônia" />
                  <Picker.Item label="Califórnia" value="Califórnia" />
                  <Picker.Item label="Campo do Coelho" value="Campo do Coelho" />
                  <Picker.Item label="Cascatinha" value="Cascatinha" />
                  <Picker.Item label="Cascata" value="Cascata" />
                  <Picker.Item label="Catarcione" value="Catarcione" />
                  <Picker.Item label="Centenário" value="Centenário" />
                  <Picker.Item label="Centro" value="Centro" />
                  <Picker.Item label="Chácara do Paraíso" value="Chácara do Paraíso" />
                  <Picker.Item label="Cônego" value="Cônego" />
                  <Picker.Item label="Conf Kika" value="Conf Kika" />
                  <Picker.Item label="Conf Kaisan" value="Conf Kaisan" />
                  <Picker.Item label="Conf Toque me" value="Conf Toque me" />
                  <Picker.Item label="Conf Dlk" value="Conf Dlk" />
                  <Picker.Item label="Conf Ypu" value="Conf Ypu" />
                  <Picker.Item label="Conf Carioca" value="Conf Carioca" />
                  <Picker.Item label="Conf Mapris" value="Conf Mapris" />
                  <Picker.Item label="Conselheiro Paulino" value="Conselheiro Paulino" />
                  <Picker.Item label="Conquista" value="Conquista" />
                  <Picker.Item label="Cordoeira" value="Cordoeira" />
                  <Picker.Item label="Córrego D'Antas" value="Córrego D'Antas" />
                  <Picker.Item label="Curral do Sol" value="Curral do Sol" />
                  <Picker.Item label="Da Graça" value="Da Graça" />
                  <Picker.Item label="Debossan" value="Debossan" />
                  <Picker.Item label="Duas Pedras" value="Duas Pedras" />
                  <Picker.Item label="Eletro Mapris" value="Stela Mapris" />
                  <Picker.Item label="Fazenda Bela Vista" value="Fazenda Bela Vista" />
                  <Picker.Item label="Fazenda da Laje" value="Fazenda da Laje" />
                  <Picker.Item label="Fazenda Rio Grande" value="Fazenda Rio Grande" />
                  <Picker.Item label="Florândia da Serra" value="Florândia da Serra" />
                  <Picker.Item label="Floresta" value="Floresta" />
                  <Picker.Item label="Furnas" value="Furnas" />
                  <Picker.Item label="Galdinópolis" value="Galdinópolis" />
                  <Picker.Item label="Girassol" value="Girassol" />
                  <Picker.Item label="Granja do Céu" value="Granja do Céu" />
                  <Picker.Item label="Granja Mimosa" value="Granja Mimosa" />
                  <Picker.Item label="Granja São Bernardo" value="Granja São Bernardo" />
                  <Picker.Item label="Granja Spinelli" value="Granja Spinelli" />
                  <Picker.Item label="Janela das Andorinhas" value="Janela das Andorinhas" />
                  <Picker.Item label="Jardim Califórnia" value="Jardim Califórnia" />
                  <Picker.Item label="Jardim Guaracy" value="Jardim Guaracy" />
                  <Picker.Item label="Jardim Marajói" value="Jardim Marajói" />
                  <Picker.Item label="Jardim Ouro Preto" value="Jardim Ouro Preto" />
                  <Picker.Item label="Jardim Sans Souci" value="Jardim Sans Souci" />
                  <Picker.Item label="Jardinlândia" value="Jardinlândia" />
                  <Picker.Item label="Lagoinha" value="Lagoinha" />
                  <Picker.Item label="Lazareto" value="Lazareto" />
                  <Picker.Item label="Lumiar" value="Lumiar" />
                  <Picker.Item label="Macaé de Cima" value="Macaé de Cima" />
                  <Picker.Item label="Marechal Rondon" value="Marechal Rondon" />
                  <Picker.Item label="Maria Teresa" value="Maria Teresa" />
                  <Picker.Item label="Maringá" value="Maringá" />
                  <Picker.Item label="Mury" value="Mury" />
                  <Picker.Item label="Nossa Senhora de Fátima" value="Nossa Senhora de Fátima" />
                  <Picker.Item label="Nova Aurora" value="Nova Aurora" />
                  <Picker.Item label="Nova Germânia" value="Nova Germânia" />
                  <Picker.Item label="Nova Suíça" value="Nova Suíça" />
                  <Picker.Item label="Olaria" value="Olaria" />
                  <Picker.Item label="Oscar Schultz" value="Oscar Schultz" />
                  <Picker.Item label="Paissandu" value="Paissandu" />
                  <Picker.Item label="Paraíso" value="Paraíso" />
                  <Picker.Item label="Parque das Flores" value="Parque das Flores" />
                  <Picker.Item label="Parque São Clemente" value="Parque São Clemente" />
                  <Picker.Item label="Perissê" value="Perissê" />
                  <Picker.Item label="Pilões" value="Pilões" />
                  <Picker.Item label="Ponte Branca" value="Ponte Branca" />
                  <Picker.Item label="Ponte da Saudade" value="Ponte da Saudade" />
                  <Picker.Item label="Ponte dos Alemães" value="Ponte dos Alemães" />
                  <Picker.Item label="Ponte Preta" value="Ponte Preta" />
                  <Picker.Item label="Prado" value="Prado" />
                  <Picker.Item label="Rio Bonito" value="Rio Bonito" />
                  <Picker.Item label="Rio Grande de Cima" value="Rio Grande de Cima" />
                  <Picker.Item label="Riograndina" value="Riograndina" />
                  <Picker.Item label="Rui Sanglard" value="Rui Sanglard" />
                  <Picker.Item label="Salinas" value="Salinas" />
                  <Picker.Item label="Salusse" value="Salusse" />
                  <Picker.Item label="Sans Souci" value="Sans Souci" />
                  <Picker.Item label="Santa Bernadete" value="Santa Bernadete" />
                  <Picker.Item label="Santa Cruz" value="Santa Cruz" />
                  <Picker.Item label="Santa Terezinha" value="Santa Terezinha" />
                  <Picker.Item label="Santiago" value="Santiago" />
                  <Picker.Item label="Santo André" value="Santo André" />
                  <Picker.Item label="São Geraldo" value="São Geraldo" />
                  <Picker.Item label="Stela Mapris" value="Stela Mapris" />
                  <Picker.Item label="Theodoro" value="Theodoro" />
                  
                  
                  
  
                </Picker>
              </View>
    
              <TextInput
                style={styles.input}
                placeholder="Endereço"
                value={endereço}
                onChangeText={setendereço}
              />
    
              <TouchableOpacity style={styles.botao} onPress={handleSalvarCliente}>
                <Text style={styles.textoBotao}>
                  {editandoIndex !== null ? 'Atualizar Cliente' : 'Salvar Cliente'}
                </Text>
              </TouchableOpacity>
    
              {editandoIndex === null && (
                <TouchableOpacity style={styles.botao1} onPress={buscarClientes}>
                  <Text style={styles.textoBotao}>Ver Clientes Salvos</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    );
  }
  
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      paddingTop: 30,
      backgroundColor: '#f0f8ff',
      
    },
    botaoExcluir: {
      color: '#9b683e',
      fontWeight: 'bold',
      marginTop: 10,
      
      fontSize: 18,
      
    },
    botao: {
      backgroundColor: '#fdd4e6',
      paddingVertical: 15,
      paddingHorizontal: 30,
      borderRadius: 8,
      alignItems: 'center',
      alignSelf: 'center',
      width: '80%',
      marginBottom: 35,
      
    },
    botaoEditar: {
      color: '#DAA520',  // Cor do texto do botão de editar
      fontWeight: 'bold',
      
      marginTop: 10,
      fontSize: 18,
    },
    botao1: {
      backgroundColor: '#fdd4e6',
      paddingVertical: 15,
      paddingHorizontal: 30,
      borderRadius: 8,
      alignItems: 'center',
      alignSelf: 'center',
      width: '80%',
      
      
    },
    textoBotao: {
      color: '#000',
      fontSize: 18,
      fontWeight: 'bold',
      
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      marginBottom: 10,
      
      alignSelf: 'center',
      
    },
    input: {
      borderWidth: 1,
      borderColor: '#000',
      width: '80%',
      padding: 10,
      marginBottom: 10,
      borderRadius: 5,
      
      alignSelf: 'center',
      
    },
    inputBusca: {
      flex: 1,
      height: 40,
      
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
    card: {
      backgroundColor: '#fef6e9',
      padding: 13,
      marginVertical: 5,
      borderRadius: 10,
      width: '100%',  // Atualizado
      alignSelf: 'center',  // Garante centralização
    },
    nome: {
      fontWeight: 'bold',
      fontSize: 18,
      marginBottom: 5,
    },
    bairroContainer: {
      width: '100%',       // Ocupa toda a largura da tela
      paddingHorizontal: 10,
      
      marginBottom: 10,
    },
    bairroTitulo: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 5,
      backgroundColor: '#fdd4e6',   // Destaque para o título do bairro
      padding: 8,
      borderRadius: 5,
    },
    popup: {
  position: 'absolute',
  top: '20%',
  left: '5%',
  width: '90%',
  backgroundColor: '#fff',
  borderRadius: 10,
  padding: 20,
  elevation: 10,
  shadowColor: '#000',
  shadowOpacity: 0.3,
  shadowOffset: { width: 0, height: 2 },
  shadowRadius: 5,
  zIndex: 1000,
},
popupTitulo: {
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 10,
}
  });

    function buscarClientes() {
      throw new Error('Function not implemented.');
    }
  