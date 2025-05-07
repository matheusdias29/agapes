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
  
  
  interface Cliente {
    nome: string;
    obs: string,
    telefone: string;
    bairro: string;
    endereço: string;
  }
  
  export default function CadastroClienteScreen() {
    const [nome, setNome] = useState('');
    const [obs, setobs] = useState('');
    const [telefone, setTelefone] = useState('');
    const [bairro, setBairro] = useState('');
    const [endereço, setendereço] = useState('');
    const [editandoIndex, setEditandoIndex] = useState<number | null>(null);
  
    const [mostrarClientes, setMostrarClientes] = useState(false);
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [clientesFiltrados, setClientesFiltrados] = useState<Cliente[]>([]);
    const [loading, setLoading] = useState(false);
    const [busca, setBusca] = useState('');
  
    const handleSalvarCliente = async () => {
      if (!nome || !telefone || !bairro || !endereço) {
        Alert.alert('Erro', 'Por favor, preencha todos os campos.');
        return;
      }
    
      const cliente = { nome, obs, telefone, bairro, endereço };
    
      try {
        if (editandoIndex !== null) {
          const clienteAntigo = clientes[editandoIndex];
    
          const response = await fetch('http://192.168.1.106:3000/atualizar-cliente', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              telefoneAntigo: clienteAntigo.telefone,
              nome,
              obs,
              telefone,
              bairro,
              endereço,
            }),
          });
    
          const data = await response.json();
    
          if (!response.ok) {
            throw new Error(data.mensagem || 'Erro ao atualizar');
          }
    
          alert(data.mensagem);
          setEditandoIndex(null);
        } else {
          const response = await fetch('http://192.168.1.106:3000/save-cliente', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(cliente),
          });
    
          const data = await response.json();
    
          if (!response.ok) {
            throw new Error(data.mensagem || 'Erro ao salvar');
          }
    
          alert(data.mensagem);
        }
    
        setNome('');
        setobs('')
        setTelefone('');
        setBairro('');
        setendereço('');
        buscarClientes(); // Atualiza a lista após salvar/editar
      } catch (error) {
        console.error('Erro ao enviar dados:', error);
        
      }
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
        const response = await fetch('http://192.168.1.106:3000/clientes');
        const data = await response.json();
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
      const filtrados = clientes.filter(cliente =>
        cliente.nome.toLowerCase().includes(texto.toLowerCase())
      );
      setClientesFiltrados(filtrados);
    };
  
    const preencherFormulario = (cliente: Cliente, index: number) => {
      setNome(cliente.nome);
      setobs(cliente.obs);
      setTelefone(cliente.telefone);
      setBairro(cliente.bairro);
      setendereço(cliente.endereço);
      setEditandoIndex(index);
      setMostrarClientes(false);
    };
  
    const handleExcluirCliente = async (telefone: string) => {
      try {
        const response = await fetch('http://192.168.1.106:3000/excluir-cliente', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ telefone }),
        });
    
        const data = await response.json();
    
        if (!response.ok) {
          throw new Error(data.mensagem || 'Erro ao excluir');
        }
    
        alert(data.mensagem);
    
        // ⏬ Atualiza a lista após exclusão
        buscarClientes();
    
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
              placeholder="Buscar por nome"
              value={busca}
              onChangeText={filtrarClientes}
              style={styles.inputBusca}
            />
          </View>
  
          {loading ? (
            <ActivityIndicator size="large" color="#0000ff" />
          ) : (
            <FlatList
              data={clientesFiltrados}
              keyExtractor={(_, index) => index.toString()}
              renderItem={({ item, index }) => (
                  <View style={styles.card}>
                    <Text style={styles.nome}>Nome: {item.nome}</Text>
                    <Text>Observação: {item.obs}</Text>
                    <Text>Telefone: {item.telefone}</Text>
                    <Text>Bairro: {item.bairro}</Text>
                    <Text>Endereço: {item.endereço}</Text>
                    <TouchableOpacity onPress={() => handleExcluirCliente(item.telefone)}>
                  <Text style={styles.botaoExcluir}>Excluir</Text>
                </TouchableOpacity>
  
                <TouchableOpacity onPress={() => preencherFormulario(item, index)}>
          <Text style={styles.botaoEditar}>Editar</Text>
        </TouchableOpacity>
                  </View>
                
  
                
              )}
            />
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
              <Image source={require('./logo.jpeg')} style={styles.logo} />
              <Text style={styles.title}>Cadastro de Cliente</Text>
    
              <TextInput style={styles.input} placeholder="Nome" value={nome} onChangeText={setNome} />
              <TextInput style={styles.input} placeholder="observação (opcinal)" value={obs} onChangeText={setobs} />
              <TextInput style={styles.input} placeholder="Telefone" value={telefone} onChangeText={setTelefone} />
    
              <View style={styles.input}>
                <Picker selectedValue={bairro} onValueChange={(itemValue) => setBairro(itemValue)}>
                <Picker.Item label="Selecione um bairro" value="" />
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
                  <Picker.Item label="Muri" value="Muri" />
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
      justifyContent: 'flex-start',
      alignItems: 'center',
      gap: 30,
      paddingTop: 50,
      backgroundColor: '#f0f8ff',
    },
    botaoExcluir: {
      color: 'red',
      fontWeight: 'bold',
      marginTop: 10,
      fontSize: 18,
      
    },
    botao: {
      backgroundColor: '#007BFF',
      paddingVertical: 15,
      paddingHorizontal: 30,
      borderRadius: 8,
      alignItems: 'center',
      width: '80%',
    },
    botaoEditar: {
      color: 'blue',  // Cor do texto do botão de editar
      fontWeight: 'bold',
      marginTop: 10,
      fontSize: 18,
    },
    botao1: {
      backgroundColor: '#ffd700',
      paddingVertical: 15,
      paddingHorizontal: 30,
      borderRadius: 8,
      alignItems: 'center',
      width: '80%',
    },
    textoBotao: {
      color: '#fff',
      fontSize: 18,
      fontWeight: 'bold',
    },
    logo: {
      width: 150,
      height: 150,
      marginBottom: 10,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      marginBottom: 10,
    },
    input: {
      borderWidth: 1,
      borderColor: '#000',
      width: '80%',
      padding: 10,
      marginBottom: 10,
      borderRadius: 5,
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
    },
    card: {
      backgroundColor: '#fef6e9',
      padding: 13,
      marginVertical: 5,
      borderRadius: 10,
      width: '90%',
    },
    nome: {
      fontWeight: 'bold',
      fontSize: 18,
      marginBottom: 5,
    },
  });
  