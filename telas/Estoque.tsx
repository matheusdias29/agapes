import React, { useState, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, Image, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE } from '../utils/api';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

const categorias = ['Roupas', 'Eletrônicos', 'Cama, mesa e banho'];

const Estoque = () => {
  const navigation = useNavigation<any>();

  const [showAddModal, setShowAddModal] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novaCategoria, setNovaCategoria] = useState<string>(categorias[0]);
  const [novaQuantidade, setNovaQuantidade] = useState('');
  const [fotoBase64, setFotoBase64] = useState<string | null>(null);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [loadingProdutos, setLoadingProdutos] = useState(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [valorNovo, setValorNovo] = useState('');
  const [variacoes, setVariacoes] = useState<Array<{ nome: string; quantidade: string; valor: string }>>([]);
  const [showVariacoesModal, setShowVariacoesModal] = useState(false);


  const fetchProdutos = async () => {
    setLoadingProdutos(true);
    try {
      const resp = await fetch(`${API_BASE}/produtos`);
      const data = await resp.json();
      setProdutos(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Erro ao carregar produtos:', e);
    } finally {
      setLoadingProdutos(false);
    }
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: 'Estoque',
      headerRight: () => (
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={{ paddingHorizontal: 8 }}>
          <Ionicons name="add" size={24} color="#007BFF" />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  // carregar ao entrar na tela
  React.useEffect(() => {
    fetchProdutos();
  }, []);

  const handleSalvarProduto = async () => {
    if (!novoNome.trim()) {
      Alert.alert('Validação', 'Informe o nome do produto.');
      return;
    }

    // Quando há variações, a quantidade total é a soma das variações e os campos
    // de quantidade/valor do produto principal não são obrigatórios.
    let quantidadeEnviar = 0;
    if (variacoes.length > 0) {
      const total = variacoes
        .map((v) => Number(v.quantidade || 0))
        .reduce((acc, n) => acc + (isNaN(n) ? 0 : n), 0);
      if (total <= 0) {
        Alert.alert('Validação', 'Informe quantidade para pelo menos uma variação.');
        return;
      }
      quantidadeEnviar = total;
    } else {
      // Sem variações: validar quantidade e valor do produto
      if (!novaQuantidade.trim() || isNaN(Number(novaQuantidade))) {
        Alert.alert('Validação', 'Informe a quantidade válida.');
        return;
      }
      quantidadeEnviar = Number(novaQuantidade);
      if (!valorNovo.trim() || isNaN(Number(valorNovo))) {
        Alert.alert('Validação', 'Informe o valor válido.');
        return;
      }
    }

    try {
      const resp = await fetch(`${API_BASE}/produtos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: novoNome,
          categoria: novaCategoria,
          quantidade: quantidadeEnviar,
          valor: variacoes.length === 0 ? Number(valorNovo) : undefined,
          variacoes:
            variacoes.length > 0
              ? variacoes.map((v) => ({ nome: v.nome, quantidade: Number(v.quantidade || 0), valor: Number(v.valor || 0) }))
              : undefined,
          fotoBase64,
        }),
      });
      if (!resp.ok) throw new Error('Falha na criação do produto');
      const data = await resp.json();
      Alert.alert('Sucesso', `Produto "${data?.produto?.nome}" adicionado.`);
      await fetchProdutos();
    } catch (e: any) {
      Alert.alert('Erro', e?.message || 'Não foi possível salvar o produto');
    }
    setShowAddModal(false);
    setNovoNome('');
    setNovaCategoria(categorias[0]);
    setNovaQuantidade('');
    setValorNovo('');
    setVariacoes([]);
    setFotoBase64(null);
  };

  const escolherFoto = async () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => setFotoBase64(reader.result as string);
          reader.readAsDataURL(file);
        }
      };
      input.click();
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão', 'Precisamos de acesso às suas fotos para continuar.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.4,
        allowsEditing: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const mime = asset.mimeType || 'image/jpeg';
        if (asset.base64) {
          const dataUri = `data:${mime};base64,${asset.base64}`;
          setFotoBase64(dataUri);
        } else if (asset.uri) {
          try {
            const b64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.Base64 });
            const dataUri = `data:${mime};base64,${b64}`;
            setFotoBase64(dataUri);
          } catch (err) {
            console.warn('Falha ao converter imagem para base64', err);
            setFotoBase64(null);
          }
        }
      }
    }
  };

  const [showEditModal, setShowEditModal] = useState(false);
  const [editProduto, setEditProduto] = useState<any | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editCategoria, setEditCategoria] = useState<string>(categorias[0]);
  const [editQuantidade, setEditQuantidade] = useState('');
  const [editFotoBase64, setEditFotoBase64] = useState<string | null>(null);
  const [editVariacoes, setEditVariacoes] = useState<Array<{ nome: string; quantidade: string; valor: string }>>([]);
  const [showVariacoesEditModal, setShowVariacoesEditModal] = useState(false);
  const [editValor, setEditValor] = useState('');

  const openEdit = (p: any) => {
    setEditProduto(p);
    setEditNome(p.nome || '');
    setEditCategoria(p.categoria || categorias[0]);
    setEditQuantidade(String(p.quantidade ?? ''));
    setEditFotoBase64(p.fotoUrl || null);
    setEditVariacoes(Array.isArray(p.variacoes) ? p.variacoes.map((v: any) => ({ nome: v?.nome || '', quantidade: String(v?.quantidade ?? ''), valor: String(v?.valor ?? '') })) : []);
    setEditValor(String(p.valor ?? ''));
    setShowEditModal(true);
  };

  const escolherFotoEdicao = async () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => setEditFotoBase64(reader.result as string);
          reader.readAsDataURL(file);
        }
      };
      input.click();
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão', 'Precisamos de acesso às suas fotos para continuar.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.4,
        allowsEditing: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const mime = asset.mimeType || 'image/jpeg';
        if (asset.base64) {
          const dataUri = `data:${mime};base64,${asset.base64}`;
          setEditFotoBase64(dataUri);
        } else if (asset.uri) {
          try {
            const b64 = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.Base64 });
            const dataUri = `data:${mime};base64,${b64}`;
            setEditFotoBase64(dataUri);
          } catch (err) {
            console.warn('Falha ao converter imagem para base64 (edição)', err);
            setEditFotoBase64(null);
          }
        }
      }
    }
  };

  const handleAtualizarProduto = async () => {
    if (!editProduto) return;
    if (!editNome.trim()) {
      Alert.alert('Validação', 'Informe o nome do produto.');
      return;
    }
  
    let quantidadeEnviar = 0;
    if (editVariacoes.length > 0) {
      const total = editVariacoes
        .map((v) => Number(v.quantidade || 0))
        .reduce((acc, n) => acc + (isNaN(n) ? 0 : n), 0);
      if (total <= 0) {
        Alert.alert('Validação', 'Informe quantidade para pelo menos uma variação.');
        return;
      }
      quantidadeEnviar = total;
    } else {
      if (!editQuantidade.trim() || isNaN(Number(editQuantidade))) {
        Alert.alert('Validação', 'Informe a quantidade válida.');
        return;
      }
      quantidadeEnviar = Number(editQuantidade);
    }
  
    try {
      const body: any = {
        nome: editNome,
        categoria: editCategoria,
        quantidade: quantidadeEnviar,
      };
      if (editVariacoes.length > 0) {
        body.variacoes = editVariacoes.map((v) => ({ nome: v.nome, quantidade: Number(v.quantidade || 0), valor: Number(v.valor || 0) }));
      } else if (editValor && !isNaN(Number(editValor))) {
        body.valor = Number(editValor);
      }
      // apenas envia base64 se for data URI
      if (editFotoBase64 && editFotoBase64.startsWith('data:')) {
        body.fotoBase64 = editFotoBase64;
      }
      const resp = await fetch(`${API_BASE}/produtos/${editProduto.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!resp.ok) throw new Error('Falha na atualização do produto');
      const data = await resp.json();
      Alert.alert('Sucesso', `Produto "${data?.produto?.nome}" atualizado.`);
      setShowEditModal(false);
      setEditProduto(null);
      await fetchProdutos();
    } catch (e: any) {
      Alert.alert('Erro', e?.message || 'Não foi possível atualizar o produto');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Estoque</Text>

      <View style={styles.card}>
        <Text style={styles.text}>Categorias</Text>
        <View style={styles.categoriasRow}>
          {categorias.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoriaButton, categoriaSelecionada === cat && styles.categoriaButtonAtiva]}
              onPress={() => setCategoriaSelecionada(categoriaSelecionada === cat ? null : cat)}
            >
              <Text style={[styles.categoriaText, categoriaSelecionada === cat && styles.categoriaTextAtiva]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={[styles.input, { marginTop: 8 }]}
          placeholder="Pesquisar produto pelo nome"
          value={busca}
          onChangeText={setBusca}
        />
      </View>

      <View style={[styles.card, { marginTop: 12 }] }>
        <Text style={styles.text}>Estoque Atual</Text>
        {loadingProdutos ? (
          <Text style={styles.subText}>Carregando produtos...</Text>
        ) : produtos.length === 0 ? (
          <Text style={styles.subText}>Nenhum produto cadastrado.</Text>
        ) : (
          (categoriaSelecionada ? produtos.filter((item) => item.categoria === categoriaSelecionada) : produtos)
             .filter((item) => item?.nome?.toLowerCase().includes(busca.toLowerCase()))
             .map((p) => (
             <TouchableOpacity key={p.id} style={styles.produtoItem} onPress={() => openEdit(p)}>
               <View style={{ flex: 1 }}>
                 <Text style={styles.produtoNome}>{p.nome}</Text>
                 <Text style={styles.produtoMeta}>{p.categoria} • Qtd: {p.quantidade}</Text>
               </View>
               {p.fotoUrl ? (
                 <Image source={{ uri: p.fotoUrl }} style={styles.produtoImg} />
               ) : (
                 <View style={[styles.produtoImg, { backgroundColor: '#eee', alignItems: 'center', justifyContent: 'center' }] }>
                   <Ionicons name="image" size={22} color="#999" />
                 </View>
               )}
             </TouchableOpacity>
           ))
        )}
      </View>



      <Modal visible={showAddModal} transparent animationType="fade" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Adicionar Produto</Text>

            <TextInput
              style={styles.input}
              placeholder="Nome do produto"
              value={novoNome}
              onChangeText={setNovoNome}
            />

            <View style={styles.categoriasRow}>
              {categorias.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoriaButton, novaCategoria === cat && styles.categoriaButtonAtiva]}
                  onPress={() => setNovaCategoria(cat)}
                >
                  <Text style={[styles.categoriaText, novaCategoria === cat && styles.categoriaTextAtiva]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Botão para variações */}
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EAF3FF', alignSelf: 'flex-start', marginBottom: 8, flexDirection: 'row' }]} onPress={() => setShowVariacoesModal(true)}>
              <Ionicons name="add" size={18} color="#007BFF" />
              <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Cores/Tamanhos</Text>
            </TouchableOpacity>

            {/* Resumo das variações */}
            {variacoes.length > 0 && (
              <View style={{ marginBottom: 8 }}>
                {variacoes.map((v, idx) => (
                  <Text key={idx} style={{ fontSize: 13, color: '#333' }}>
                    Variação {idx + 1}: {v.nome || '-'} • Qtd: {v.quantidade || '0'} • Valor: {v.valor || '0'}
                  </Text>
                ))}
              </View>
            )}

            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EAF3FF', alignSelf: 'flex-start', marginBottom: 8 }]} onPress={escolherFoto}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="image-outline" size={18} color="#007BFF" />
                <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Adicionar foto (opcional)</Text>
              </View>
            </TouchableOpacity>

            {fotoBase64 && (
              <Image source={{ uri: fotoBase64 }} style={{ width: 100, height: 100, borderRadius: 8, marginBottom: 8 }} />
            )}

            {/* Campos de quantidade e valor aparecem apenas quando NÃO há variações */}
            {variacoes.length === 0 && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Quantidade"
                  keyboardType="numeric"
                  value={novaQuantidade}
                  onChangeText={setNovaQuantidade}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Valor"
                  keyboardType="numeric"
                  value={valorNovo}
                  onChangeText={setValorNovo}
                />
              </>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#999' }]} onPress={() => setShowAddModal(false)}>
                <Text style={styles.actionText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#007BFF' }]} onPress={handleSalvarProduto}>
                <Text style={[styles.actionText, { color: '#fff' }]}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Variações */}
      <Modal visible={showVariacoesModal} transparent animationType="fade" onRequestClose={() => setShowVariacoesModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Variações (cores/tamanhos)</Text>

            {variacoes.map((v, idx) => (
              <View key={idx} style={{ marginBottom: 12 }}>
                <Text style={{ fontWeight: '600', marginBottom: 6 }}>Variação {idx + 1}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Nome da variação"
                    value={v.nome}
                    onChangeText={(text) => {
                      const copy = [...variacoes];
                      copy[idx] = { ...copy[idx], nome: text };
                      setVariacoes(copy);
                    }}
                  />
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EAF3FF', marginLeft: 8 }]} onPress={() => setVariacoes([...variacoes, { nome: '', quantidade: '', valor: '' }])}>
                    <Ionicons name="add" size={18} color="#007BFF" />
                    <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Adicionar variação</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Quantidade"
                    keyboardType="numeric"
                    value={v.quantidade}
                    onChangeText={(text) => {
                      const copy = [...variacoes];
                      copy[idx] = { ...copy[idx], quantidade: text };
                      setVariacoes(copy);
                    }}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Valor"
                    keyboardType="numeric"
                    value={v.valor}
                    onChangeText={(text) => {
                      const copy = [...variacoes];
                      copy[idx] = { ...copy[idx], valor: text };
                      setVariacoes(copy);
                    }}
                  />
                </View>
              </View>
            ))}

            {variacoes.length === 0 && (
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EAF3FF', alignSelf: 'flex-start', marginBottom: 8, flexDirection: 'row' }]} onPress={() => setVariacoes([{ nome: '', quantidade: '', valor: '' }])}>
                <Ionicons name="add" size={18} color="#007BFF" />
                <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Adicionar variação</Text>
              </TouchableOpacity>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#999' }]} onPress={() => setShowVariacoesModal(false)}>
                <Text style={styles.actionText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#007BFF' }]} onPress={() => setShowVariacoesModal(false)}>
                <Text style={[styles.actionText, { color: '#fff' }]}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Editar Variações */}
      <Modal visible={showVariacoesEditModal} transparent animationType="fade" onRequestClose={() => setShowVariacoesEditModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Editar variações</Text>

            {editVariacoes.map((v, idx) => (
              <View key={idx} style={{ marginBottom: 12 }}>
                <Text style={{ fontWeight: '600', marginBottom: 6 }}>Variação {idx + 1}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Nome da variação"
                    value={v.nome}
                    onChangeText={(text) => {
                      const copy = [...editVariacoes];
                      copy[idx] = { ...copy[idx], nome: text };
                      setEditVariacoes(copy);
                    }}
                  />
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#FDECEC', marginLeft: 8 }]}
                    onPress={() => {
                      const copy = [...editVariacoes];
                      copy.splice(idx, 1);
                      setEditVariacoes(copy);
                    }}
                  >
                    <Ionicons name="trash" size={18} color="#D9534F" />
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Quantidade"
                    keyboardType="numeric"
                    value={v.quantidade}
                    onChangeText={(text) => {
                      const copy = [...editVariacoes];
                      copy[idx] = { ...copy[idx], quantidade: text };
                      setEditVariacoes(copy);
                    }}
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Valor"
                    keyboardType="numeric"
                    value={v.valor}
                    onChangeText={(text) => {
                      const copy = [...editVariacoes];
                      copy[idx] = { ...copy[idx], valor: text };
                      setEditVariacoes(copy);
                    }}
                  />
                </View>
              </View>
            ))}

            {editVariacoes.length === 0 && (
              <Text style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>Sem variações. Adicione abaixo.</Text>
            )}

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#EAF3FF', alignSelf: 'flex-start', marginBottom: 8, flexDirection: 'row' }]}
              onPress={() => setEditVariacoes([...editVariacoes, { nome: '', quantidade: '', valor: '' }])}
            >
              <Ionicons name="add" size={18} color="#007BFF" />
              <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Adicionar variação</Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#999' }]} onPress={() => setShowVariacoesEditModal(false)}>
                <Text style={styles.actionText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#007BFF' }]} onPress={() => setShowVariacoesEditModal(false)}>
                <Text style={[styles.actionText, { color: '#fff' }]}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Editar */}
      <Modal visible={showEditModal} transparent animationType="fade" onRequestClose={() => setShowEditModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.modalTitle, { flex: 1, textAlign: 'center', marginBottom: 0 }]}>Editar Produto</Text>
              {editProduto && (
                <TouchableOpacity
                  onPress={() => {
                    Alert.alert('Excluir produto', `Deseja excluir "${editProduto?.nome}"?`, [
                      { text: 'Cancelar', style: 'cancel' },
                      {
                        text: 'Excluir',
                        style: 'destructive',
                        onPress: async () => {
                          try {
                            const resp = await fetch(`${API_BASE}/produtos/${editProduto.id}`, { method: 'DELETE' });
                            if (!resp.ok) throw new Error('Falha ao excluir produto');
                            await fetchProdutos();
                            setShowEditModal(false);
                            setEditProduto(null);
                          } catch (e: any) {
                            Alert.alert('Erro', e?.message || 'Não foi possível excluir o produto');
                          }
                        },
                      },
                    ]);
                  }}
                  style={{ padding: 6 }}
                >
                  <Ionicons name="trash" size={20} color="#D9534F" />
                </TouchableOpacity>
              )}
            </View>
 
              <TextInput
                style={styles.input}
                placeholder="Nome do produto"
                value={editNome}
                onChangeText={setEditNome}
              />
 
              <View style={styles.categoriasRow}>
                {categorias.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoriaButton, editCategoria === cat && styles.categoriaButtonAtiva]}
                    onPress={() => setEditCategoria(cat)}
                  >
                    <Text style={[styles.categoriaText, editCategoria === cat && styles.categoriaTextAtiva]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>
 
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EAF3FF', alignSelf: 'flex-start', marginBottom: 8 }]} onPress={escolherFotoEdicao}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="image-outline" size={18} color="#007BFF" />
                <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Alterar foto</Text>
              </View>
            </TouchableOpacity>
 
              {editFotoBase64 && (
                <Image source={{ uri: editFotoBase64 }} style={{ width: 100, height: 100, borderRadius: 8, marginBottom: 8 }} />
              )}
 
              {/* Variações na edição */}
              {editVariacoes.length > 0 && (
                <View style={{ marginBottom: 8 }}>
                  {editVariacoes.map((v, idx) => (
                    <Text key={idx} style={{ fontSize: 13, color: '#333' }}>
                      Variação {idx + 1}: {v.nome || '-'} • Qtd: {v.quantidade || '0'} • Valor: {v.valor || '0'}
                    </Text>
                  ))}
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#EAF3FF', alignSelf: 'flex-start', marginTop: 8, flexDirection: 'row' }]} onPress={() => setShowVariacoesEditModal(true)}>
                    <Ionicons name="pencil" size={18} color="#007BFF" />
                    <Text style={{ marginLeft: 6, color: '#007BFF', fontWeight: '600' }}>Editar variações</Text>
                  </TouchableOpacity>
                </View>
              )}

            {/* Campos de quantidade e valor na edição aparecem apenas quando NÃO há variações */}
            {editVariacoes.length === 0 && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Quantidade"
                  keyboardType="numeric"
                  value={editQuantidade}
                  onChangeText={setEditQuantidade}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Valor"
                  keyboardType="numeric"
                  value={editValor}
                  onChangeText={setEditValor}
                />
              </>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#999' }]} onPress={() => setShowEditModal(false)}>
                <Text style={styles.actionText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#007BFF' }]} onPress={handleAtualizarProduto}>
                <Text style={[styles.actionText, { color: '#fff' }]}>Salvar alterações</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    elevation: 3,
  },
  text: {
    fontSize: 18,
    color: '#000',
    marginBottom: 8,
  },
  subText: {
    fontSize: 14,
    color: '#666',
  },
  categoriasRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoriaButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAFA',
  },
  categoriaButtonAtiva: {
    borderColor: '#007BFF',
    backgroundColor: '#EAF3FF',
  },
  categoriaText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },
  categoriaTextAtiva: {
    color: '#007BFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  actionText: {
    color: '#333',
    fontWeight: '600',
  },
  // estilos da lista de produtos
  produtoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e5e5',
  },
  produtoNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  produtoMeta: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  produtoImg: {
    width: 54,
    height: 54,
    borderRadius: 8,
    marginLeft: 12,
    backgroundColor: '#f5f5f5',
  },
});

export default Estoque;