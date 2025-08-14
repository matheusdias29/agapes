import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput } from 'react-native';
import { useEffect } from 'react';

type Venda = {
  nomeCliente: string;
  categoria: string;
  produto: string;
  valor: string;
  numero: string;
  talao: string;
  parcelas: string;
  vencimento: string;
  valorParcela: number;
  data: string;
};

const Vendas = () => {
  // Estado para controlar a categoria selecionada e a venda que está sendo editada
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [vendaEditando, setVendaEditando] = useState<Venda | null>(null);

  // Estado para as vendas (simulando um banco de dados ou API)
  const [vendas, setVendas] = useState<Venda[]>([]);

useEffect(() => {
  const buscarVendas = async () => {
    try {
      const response = await fetch('http://192.168.1.106:3000/vendas'); // Substitua SEU_IP_LOCAL pelo IP da sua máquina
      const data = await response.json();
      setVendas(data);
    } catch (error) {
      console.error('Erro ao buscar vendas:', error);
    }
  };

  buscarVendas();
}, []);

  // Estado para armazenar o texto da pesquisa
  const [pesquisa, setPesquisa] = useState<string>('');

  // Filtra as vendas pela categoria selecionada
  const vendasFiltradas = vendas.filter(
    (venda) =>
      (categoriaSelecionada ? venda.categoria === categoriaSelecionada : true) && // Filtra pela categoria selecionada (se houver)
      venda.nomeCliente.toLowerCase().includes(pesquisa.toLowerCase()) // Filtra pelo nome do cliente
  );

  // Função para selecionar a categoria
  const selecionarCategoria = (categoria: string) => {
    setCategoriaSelecionada(categoria);
    setVendaEditando(null); // Resetar a venda em edição ao mudar de categoria
  };

  

  // Função para voltar para a tela de seleção de categoria
  const voltar = () => {
    setCategoriaSelecionada(null);
    setVendaEditando(null); // Limpar a edição ao voltar
  };

  // Função para editar uma venda
  const editarVenda = (venda: Venda) => {
    setVendaEditando(venda);
  };

  // Função para salvar as edições feitas em uma venda
  const salvarEdicao = async () => {
    if (vendaEditando) {
      try {
        const response = await fetch(`http://192.168.1.106:3000/vendas/`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(vendaEditando),
        });
  
        if (response.ok) {
          const updatedVenda = await response.json();
          setVendas((prevVendas) =>
            prevVendas.map((venda) =>
              venda.talao === updatedVenda.talao ? updatedVenda : venda
            )
          );
          
          setVendaEditando(null); // Limpa a edição após salvar
        } else {
          console.error('Erro ao atualizar venda:', response.statusText);
        }
      } catch (error) {
        console.error('Erro ao enviar dados para a API:', error);
      }
    }
  };

  // Função para cancelar a edição e voltar
  const cancelarEdicao = () => {
    setVendaEditando(null); // Volta sem salvar
  };

  return (
    <View style={styles.container}>
      {/* Se não houver categoria selecionada, exibe os botões */}
      {!categoriaSelecionada && !vendaEditando ? (
        <>
          <Text style={styles.title}>Escolha a Categoria</Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => selecionarCategoria('cama, mesa e banho')}
          >
            <Text style={styles.buttonText}>Cama, Mesa e Banho</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => selecionarCategoria('Roupas')}
          >
            <Text style={styles.buttonText}>Roupas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => selecionarCategoria('Eletrônicos')}
          >
            <Text style={styles.buttonText}>Eletrônicos</Text>
          </TouchableOpacity>
        </>
      ) : null}

      {/* Exibe a barra de pesquisa */}
      {categoriaSelecionada && !vendaEditando ? (
        <TextInput
          style={styles.input}
          value={pesquisa}
          onChangeText={setPesquisa}
          placeholder="Pesquisar por cliente"
        />
      ) : null}

      {/* Exibe a lista de vendas filtradas quando há uma categoria selecionada */}
      {categoriaSelecionada && !vendaEditando ? (
        <View style={styles.categoryContent}>
          <Text style={styles.categoryTitle}>
            Categoria selecionada: {categoriaSelecionada}
          </Text>

          {vendasFiltradas.length > 0 ? (
            <FlatList
              data={vendasFiltradas}
              keyExtractor={(item) => item.numero}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => editarVenda(item)} style={styles.item}>
                  <Text>Cliente: {item.nomeCliente}</Text>
                  <Text>Produto: {item.produto}</Text>
                  <Text>Valor: R$ {item.valor}</Text>
                  <Text>Parcelas: {item.parcelas}x</Text>
                  <Text>Vencimento: {item.vencimento}</Text>
                </TouchableOpacity>
              )}
            />
          ) : (
            <Text style={styles.noItemsText}>Nenhuma venda encontrada para esta categoria.</Text>
          )}

          {/* Botão para voltar e selecionar outra categoria */}
          <TouchableOpacity style={styles.button} onPress={voltar}>
            <Text style={styles.buttonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Se estiver editando uma venda, mostra o formulário de edição */}
      {vendaEditando && (
        <View style={styles.editContainer}>
          <Text style={styles.editTitle}>Editar Venda</Text>

          <TextInput
            style={styles.input}
            value={vendaEditando.nomeCliente}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, nomeCliente: text })}
            placeholder="Nome do Cliente"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.produto}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, produto: text })}
            placeholder="Produto"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.valor}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, valor: text })}
            placeholder="Valor"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.numero}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, numero: text })}
            placeholder="Número do Pedido"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.talao}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, talao: text })}
            placeholder="Número do Talão"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.parcelas}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, parcelas: text })}
            placeholder="Parcelas"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.vencimento}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, vencimento: text })}
            placeholder="Vencimento"
          />
          <TextInput
            style={styles.input}
            value={String(vendaEditando.valorParcela)}
            onChangeText={(text) =>
              setVendaEditando({ ...vendaEditando, valorParcela: parseFloat(text) })
            }
            placeholder="Valor da Parcela"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.input}
            value={vendaEditando.data}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, data: text })}
            placeholder="Data"
          />

          {/* Botões de salvar e cancelar */}
          <TouchableOpacity style={styles.button} onPress={salvarEdicao}>
            <Text style={styles.buttonText}>Salvar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={cancelarEdicao}>
            <Text style={styles.buttonText}>Voltar sem salvar</Text>
          </TouchableOpacity>
        </View>
      )}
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
  input: {
    width: '100%',
    padding: 10,
    marginVertical: 5,
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 5,
  },
  categoryContent: { width: '100%' },
  categoryTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  item: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  noItemsText: { color: 'gray' },
  editContainer: { width: '100%', padding: 20 },
  editTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
});

export default Vendas;
