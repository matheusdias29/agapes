import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Modal from 'react-native-modal';
import { Ionicons } from '@expo/vector-icons'; // Lupa (instale: expo install @expo/vector-icons)
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker'; // Importando o DateTimePicker
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import dayjs from 'dayjs'
import * as FileSystem from 'expo-file-system';
import { API_BASE } from '../utils/api';



interface Cliente {
  id: string;
  nome: string;
  obs: string;
  telefone: string;
  bairro: string;
  indicadorId?: string;
}

interface ParcelaDetalhe {
  valorParcela: number | string;
  numero: number;
  paga: boolean;
  vencimento: string;
  dataPagamento: string; 
}

interface Venda {
  titulo: string,
  idCliente: string
  nome: string;
  finalizada: boolean;
  pagoAvista: boolean;
  nomeCliente: string;
  obsCliente: string;
  categoria: string;
  produto: string[];
  desconto: string;
  valor: string;
  valorEntrada: string;
  number: string;
  numero: string;
  talao: string;
  parcelas: string;
  vencimento: string;
  proxvencimento: string;
  valorParcela: number;
  data: string;
  atrasado: boolean;
  parcelasDetalhes?: ParcelaDetalhe[];
  
}


export default function HistoricoVendasScreen() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [vendasCliente, setVendasCliente] = useState<Venda[]>([]);
  const [total, settotal] = useState<Venda[]>([]);
  const [loading, setLoading] = useState(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);
  const [vendaEditando, setVendaEditando] = useState<Venda | null>(null);
  const [filtroFinalizadas, setFiltroFinalizadas] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [valorPago, setValorPago] = useState<string>('');
  const [parcelaAtual, setParcelaAtual] = useState<ParcelaDetalhe | null>(null);
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [totalAtual, setTotalAtual] = useState(0);

  const [bairro, setBairro] = useState('');
  const [clientesAgrupados, setClientesAgrupados] = useState<{ [bairro: string]: Cliente[] }>({});
  
  const [mostrarClientes, setMostrarClientes] = useState(false);
  const [clientesFiltrados, setClientesFiltrados] = useState<Cliente[]>([]);
  const [busca, setBusca] = useState('');
  const [bairroFiltro, setBairroFiltro] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [vencimentoFinal, setVencimentoFinal] = useState<string | null>(null);
  const [vencimento, setVencimento] = useState('');

  const [htmlEditavel, setHtmlEditavel] = useState('');
  const [modalVisivel, setModalVisivel] = useState(false);

  const [nomeArquivo, setNomeArquivo] = useState("relatorio-vendas");

  const [categoriaSelecionada, setCategoriaSelecionada] = useState('');

  const [todosClientes, setTodosClientes] = useState<Cliente[]>([]);

  const [modalRenomearVisivel, setModalRenomearVisivel] = useState(false);
const [nomeArquivoo, setNomeArquivoo] = useState('');
const [vendaSelecionadaParaPDF, setVendaSelecionadaParaPDF] = useState<any>(null);

const [parcelasSelecionadas, setParcelasSelecionadas] = useState<number[]>([]);
const [selectAll, setSelectAll] = useState(false);

const [modalValorPagoVisible, setModalValorPagoVisible] = useState(false);
const [modalResetParcelasVisible, setModalResetParcelasVisible] = useState(false);

const [ocultarValores, setOcultarValores] = useState(false);


const parcelas = vendaEditando?.parcelasDetalhes ?? [];

  useEffect(() => {
    setSelectAll(parcelas.length > 0 && parcelasSelecionadas.length === parcelas.length);
  }, [parcelasSelecionadas, parcelas.length]);

  const toggleSelectAll = (valor: boolean) => {
    setSelectAll(valor);
    if (valor) {
      // Marca todas as parcelas
      setParcelasSelecionadas(parcelas.map((_, i) => i));
    } else {
      // Desmarca todas
      setParcelasSelecionadas([]);
    }
  };
  



  const categorias = [ 'Roupas','Eletrônicos','Cama, mesa e banho'];

  
  const parseValor = (valor: string | number): number => {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string') {
    // Remove pontos de milhar e troca vírgula por ponto
    const normalizado = valor.replace(/\./g, '').replace(',', '.');
    const convertido = parseFloat(normalizado);
    return isNaN(convertido) ? 0 : convertido;
  }
  return 0;
};

  const handleDateChange = (event: any, selectedDate: Date | undefined) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(false);
    setVencimentoFinal(currentDate.toISOString().split('T')[0]);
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


  useFocusEffect(
    useCallback(() => {
      carregarClientes();
    }, [])
  );
  const verificarSeVendaFinalizada = (parcelasDetalhes?: ParcelaDetalhe[]): boolean => {
    return parcelasDetalhes?.every((parcela) => parcela.paga) ?? false;
  };

  const atualizarParcelaNoBackend = async (parcela: ParcelaDetalhe) => {
    try {
      await fetch(`${API_BASE}/vendas/parcelas`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          talao: vendaEditando?.talao, 
          numeroParcela: parcela.numero, 
          paga: parcela.paga,
          valorPago: parcela.valorParcela 
        }),
      });
    } catch (error) {
      console.error('Erro ao atualizar parcela:', error);
    }
  };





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

  const abrirModalPagamento = (parcela: ParcelaDetalhe) => {
    if (parcela.paga) {
      // Desmarcar como paga e restaurar o valor original da parcela mensal
      const novasParcelas = [...(vendaEditando?.parcelasDetalhes || [])];
      const valorOriginal = vendaEditando?.valorParcela || parcela.valorParcela;
      const novaParcela = { ...parcela, paga: false, valorParcela: valorOriginal };
  
      // Atualiza a parcela no array de parcelas
      novasParcelas[parcela.numero - 1] = novaParcela;

      const proximaParcelaNaoPaga = novasParcelas.find(p => !p.paga);

      const novoVencimento = proximaParcelaNaoPaga ? proximaParcelaNaoPaga.vencimento : null;
  
      setVendaEditando((vendaAtual) => {
        if (!vendaAtual) return null;
        return {
          ...vendaAtual,
          parcelasDetalhes: novasParcelas,
          vencimento: novoVencimento || vendaAtual.vencimento,
          finalizada: false, 
        };
      });
  
      atualizarParcelaNoBackend(novaParcela);
      return;
    }
  
    setParcelaAtual(parcela);
    setValorPago('');
    setModalVisible(true);
  };
  

const confirmarPagamento = async (valorPago: number) => {
  if (!parcelaAtual || !vendaEditando) return;

  const novasParcelas = [...(vendaEditando.parcelasDetalhes || [])];
  const indiceAtual = parcelaAtual.numero - 1;

  const valorOriginal = extrairNumero(parcelaAtual.valorParcela);
  let diferenca = valorPago - valorOriginal;

  const dataPagamento = vencimentoFinal || new Date().toISOString().split('T')[0]; // formato YYYY-MM-DD

  // Atualiza parcela atual como paga, guardando valorPago numérico
  novasParcelas[indiceAtual] = {
    ...parcelaAtual,
    paga: true,
    valorParcela: valorPago,
    dataPagamento,
  };

  // Se for a última parcela e pagou menos, cria nova parcela com valor restante
  if (diferenca < 0 && indiceAtual === novasParcelas.length - 1) {
    const valorRestante = Math.abs(diferenca);
    const ultimaParcela = novasParcelas[indiceAtual];
    const dataVencimentoAtual = new Date(ultimaParcela.vencimento);
    const novoVencimento = new Date(dataVencimentoAtual);
    novoVencimento.setMonth(novoVencimento.getMonth() + 1);

    novasParcelas.push({
      numero: ultimaParcela.numero + 1,
      paga: false,
      valorParcela: valorRestante,
      vencimento: novoVencimento.toISOString().split('T')[0],
      dataPagamento: 'pendente',
    });
  }
  // Se pagou menos e não for a última parcela, soma o valor restante à próxima parcela
  else if (diferenca < 0 && indiceAtual + 1 < novasParcelas.length) {
    const proximaParcela = novasParcelas[indiceAtual + 1];
    const valorOriginalProxima = extrairNumero(proximaParcela.valorParcela);
    proximaParcela.valorParcela = `(${valorOriginalProxima} + ${Math.abs(diferenca)})`;
  }

  // Se o valor pago foi maior, desconta o excedente das últimas parcelas
  if (diferenca > 0) {
    let excedente = diferenca;

    for (let i = novasParcelas.length - 1; i >= 0 && excedente > 0; i--) {
      if (i === indiceAtual) continue;

      const valorAtualRaw = novasParcelas[i].valorParcela;
      const valorAtual = extrairNumero(valorAtualRaw);

      const desconto = Math.min(excedente, valorAtual);
      const novoValor = valorAtual - desconto;

      if (typeof valorAtualRaw === 'string' && valorAtualRaw.includes('+')) {
        novasParcelas[i].valorParcela = novoValor;
      } else {
        novasParcelas[i].valorParcela = novoValor;
      }

      excedente -= desconto;
    }
  }

  // Verifica se todas as parcelas estão pagas
  const vendaFinalizada = verificarSeVendaFinalizada(novasParcelas);

  // Define novo vencimento com base na próxima parcela não paga
  const proximaParcelaNaoPaga = novasParcelas.find(p => !p.paga);
  const novoVencimento = proximaParcelaNaoPaga ? proximaParcelaNaoPaga.vencimento : null;

  // Atualiza o estado da venda
  setVendaEditando((vendaAtual) => {
    if (!vendaAtual) return null;
    return {
      ...vendaAtual,
      parcelasDetalhes: novasParcelas,
      vencimento: novoVencimento || vendaAtual.vencimento,
      finalizada: vendaFinalizada,
    };
  });

  try {
    await atualizarParcelaNoBackend({
      ...parcelaAtual,
      paga: true,
      valorParcela: valorPago,
      dataPagamento,
    });
    Alert.alert('Sucesso', 'Pagamento atualizado no servidor');
  } catch (error) {
    Alert.alert('Erro', 'Erro ao atualizar o pagamento no servidor');
    console.error('Erro ao atualizar parcela no backend:', error);
  }

  setModalVisible(false);
  setValorPago('');
  setParcelaAtual(null);
};


const formatarValorParcela = (valorParcela: string | number) => {
  if (typeof valorParcela === 'number') {
    return valorParcela.toFixed(2); // ex: 150.00
  }
  return valorParcela; // já está no formato (100 + 50) ou algo assim
};

const calcularTotalPorCategoria = (vendas: Venda[], categoria: string): number => {
  const agora = new Date();
  const mesAtual = agora.getMonth();
  const anoAtual = agora.getFullYear();

  return vendas.reduce((total, venda) => {
    if (
      venda.categoria !== categoria ||
      !venda.parcelasDetalhes ||
      venda.parcelasDetalhes.length === 0
    ) {
      return total;
    }

    const totalCategoria = venda.parcelasDetalhes.reduce((subTotal, parcela) => {
      const dataParcela = new Date(parcela.vencimento);

      if (
        dataParcela.getMonth() === mesAtual &&
        dataParcela.getFullYear() === anoAtual
      ) {
        const valor = parseValorFlexivel(parcela.valorParcela);
        return subTotal + valor;
      }

      return subTotal;
    }, 0);

    return total + totalCategoria;
  }, 0);
};


const gerarPDFAgrupadoPorBairro = async () => {
  // Agrupa vendas por cliente, filtrando por categoria e parcela atual do mês
  const vendasPorCliente = vendas.reduce((acc, venda) => {
    if (categoriaSelecionada && venda.categoria !== categoriaSelecionada) return acc;

    const clienteId = venda.idCliente;
    if (!acc[clienteId]) acc[clienteId] = [];

    const parcelaAtual = venda.parcelasDetalhes?.find(p => {
      if (p.paga) return false;
      const vencimento = new Date(p.vencimento);
      const hoje = new Date();
      return (
        vencimento.getMonth() === hoje.getMonth() &&
        vencimento.getFullYear() === hoje.getFullYear()
      );
    });

    if (parcelaAtual) {
      acc[clienteId].push({
        parcelaAtual,
        totalParcelas: venda.parcelasDetalhes?.length || 0,
        Number: venda.number,
        talao: venda.talao,
        nomeCliente: venda.nomeCliente,
        idCliente: clienteId,
      });
    }

    return acc;
  }, {} as Record<string, {
    parcelaAtual: ParcelaDetalhe;
    totalParcelas: number;
    talao: string;
    Number: string;
    nomeCliente: string;
    idCliente: string;
  }[]>);

  // Cria um mapa de clientes pelo ID para acesso rápido
  const clientesPorId = clientes.reduce((acc, cliente) => {
    acc[cliente.id] = cliente;
    return acc;
  }, {} as Record<string, Cliente>);

  // Agrupa clientes que não têm indicadorId por bairro
  const clientesSemIndicadorPorBairro = clientes.filter(c => !c.indicadorId).reduce((acc, cliente) => {
    if (!acc[cliente.bairro]) acc[cliente.bairro] = [];
    acc[cliente.bairro].push(cliente);
    return acc;
  }, {} as Record<string, Cliente[]>);

  // Função para montar HTML das vendas de um cliente e seus indicados recursivamente
  const montarHTMLCliente = (cliente: Cliente): string => {
    const vendasCliente = vendasPorCliente[cliente.id] || [];

    // Linhas das vendas desse cliente
    const linhasVendas = vendasCliente.map(({ parcelaAtual, totalParcelas, talao, Number, nomeCliente }) => {
      const linhaEmAtraso = parcelaAtual.valorParcela.toString().includes('(');
      return `
        <tr style="color: ${linhaEmAtraso ? 'red' : 'black'};">
          <td style="padding-left: 20px;">${nomeCliente}${cliente.obs?.trim() ? ` - ${cliente.obs}` : ''}</td>
          <td>${parcelaAtual.numero}/${totalParcelas}</td>
          <td>${Number}</td>
          <td>${talao}</td>
          <td>${formatarValorParcela(parcelaAtual.valorParcela)}</td>
          <td>${dayjs(parcelaAtual.vencimento).format('DD/MM')}</td> 
        </tr>
      `;
    }).join('');

    // Busca clientes indicados por este cliente
    const indicados = clientes.filter(c => c.indicadorId === cliente.id);

    // Monta HTML para indicados recursivamente (identação visual via padding)
    const htmlIndicados = indicados.map(indicado => montarHTMLCliente(indicado)).join('');

    return linhasVendas + htmlIndicados;
  };

  // Monta o HTML final agrupando clientes sem indicadorId por bairro
  const htmlClientesAgrupados = Object.entries(clientesSemIndicadorPorBairro).map(([bairro, clientesDoBairro]) => {
    // Para cada bairro, monta as linhas dos clientes e seus indicados
    const linhas = clientesDoBairro.map(cliente => montarHTMLCliente(cliente)).join('');

    if (!linhas) return ''; // Pula bairros sem vendas

    return `
      <tr style="background-color: #ddd; font-weight: bold;">
        <td colspan="6">${bairro}</td>
      </tr>
      ${linhas}
    `;
  }).join('');

  const html = `
    <html>
      <body style="font-family: Arial; padding: 20px;">
        <h2>Relatório de Parcelas em Aberto por Bairro${categoriaSelecionada ? ` - Categoria: ${categoriaSelecionada}` : ''}</h2>
        <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
          <thead style="background-color: #eee;">
            <tr>
              <th>CLIENTE</th>
              <th>PARC</th>
              <th>N</th>
              <th>TALÃO</th>
              <th>VALOR</th>
              <th>VENC</th>
            </tr>
          </thead>
          <tbody>
            ${htmlClientesAgrupados}
          </tbody>
        </table>
      </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  } catch (error) {
    console.error('Erro ao gerar ou compartilhar PDF:', error);
  }
};










const gerarPDF = async (nomeArquivo: string, categoriaSelecionada: string | null) => {
  if (!clienteSelecionado) {
    alert("Nenhum cliente selecionado.");
    return;
  }

 const vendasFiltradas = (categoriaSelecionada
  ? vendasCliente.filter(
      (venda) => venda.categoria === categoriaSelecionada && !venda.finalizada
    )
  : vendasCliente.filter((venda) => !venda.finalizada)
);

  const html = `
    <html>
      <body style="font-family: Arial; padding: 20px;">
        <h1>Vendas de ${clienteSelecionado.nome}</h1>
        <p><strong>Total do mês:</strong> R$ ${calcularTotalMesAtual(vendasFiltradas).toFixed(2)}</p>

        ${vendasFiltradas.map((item) => `
          <div style="margin-top: 20px; border-top: 1px solid #ccc; padding-top: 10px;">
            <p><strong>Produtos:</strong> ${Array.isArray(item.produto) ? item.produto.join(', ') : item.produto}</p>
            <p><strong>Valor:</strong> R$ ${item.valor}</p>
            <p><strong>Entrada:</strong> R$ ${item.valorEntrada}</p>
            <p><strong>Parcelas:</strong> ${item.parcelas}x de R$ ${item.valorParcela.toFixed(2)}</p>
            <p><strong>Vencimento:</strong> ${item.pagoAvista ? 'À vista' : dayjs(item.vencimento).format('DD/MM/YYYY')}</p>
            <p><strong>Próxima parcela:</strong> R$ ${item.parcelasDetalhes ? obterProximaParcela(item.parcelasDetalhes)?.toFixed(2) : '-'}</p>
            <p><strong>Status:</strong> ${item.atrasado ? 'Em atraso' : 'Em dia'}</p>

            ${item.parcelasDetalhes ? `
  <div style="margin-top: 10px;">
    <p><strong>Parcelas detalhadas:</strong></p>
    <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
      <thead>
        <tr>
          <th>Nº</th>
          <th>Valor</th>
          <th>Vencimento</th>
          <th>Pago</th>
          <th>Data de Pagamento</th>
        </tr>
      </thead>
      <tbody>
        ${item.parcelasDetalhes.map((parcela) => {
          // formatação do valor (igual antes)
          const valorCell = (() => {
            if (typeof parcela.valorParcela === 'number') {
              return parcela.valorParcela.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });
            }
            const partes = parcela.valorParcela
              ?.toString()
              .replace(/[^\d+.,-]/g, '')
              .split('+');
            if (partes.length === 2) {
              const v1 = parseFloat(partes[0].replace(',', '.'));
              const v2 = parseFloat(partes[1].replace(',', '.'));
              return `(${v1.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} + ${v2.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
            }
            const v = parseFloat(
              parcela.valorParcela
                ?.toString()
                .replace(/[^\d.,-]/g, '')
                .replace(',', '.')
            );
            return v.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            });
          })();

          const emAtraso = parcela.valorParcela?.toString().includes('(');
          const corLinha = emAtraso ? 'red' : 'black';

          return `
            <tr style="color: ${corLinha};">
              <td>${parcela.numero ?? '-'}</td>
              <td>R$ ${valorCell}</td>
              <td>${parcela.vencimento ? dayjs(parcela.vencimento).format('DD/MM/YY') : '-'}</td>
              <td>${parcela.paga ? 'Sim' : '-'}</td>
              <td>${
                parcela.paga
                  ? (parcela.dataPagamento
                      ? dayjs(parcela.dataPagamento).format('DD/MM/YY')
                      : '-')
                  : '-'
              }</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  </div>
` : ''}

          </div>
        `).join('')}
      </body>
    </html>
  `;

   try {
    // Gera o PDF, recebe o URI temporário
    const { uri } = await Print.printToFileAsync({ html });

    // Define o novo caminho com o nome que o usuário forneceu
    const novoCaminho = `${FileSystem.documentDirectory}${nomeArquivo}.pdf`;

    // Move o arquivo para o novo caminho com o nome escolhido
    await FileSystem.moveAsync({ from: uri, to: novoCaminho });

    // Compartilha o arquivo renomeado
    await Sharing.shareAsync(novoCaminho);
  } catch (error) {
    console.error("Erro ao gerar ou compartilhar PDF:", error);
    alert("Erro ao gerar ou compartilhar o PDF.");
  }
};


const gerarPDFVendaUnicaComNome = async (
  venda: any,
  nomeCliente: string,
  nomeArquivo: string
) => {
  const html = `
    <html>
      <body style="font-family: Arial; padding: 20px;">
        <h1>Venda de ${nomeCliente}</h1>

        <div style="margin-top: 20px; border-top: 1px solid #ccc; padding-top: 10px;">
          <p><strong>Produtos:</strong> ${Array.isArray(venda.produto) ? venda.produto.join(', ') : venda.produto}</p>
          <p><strong>Valor:</strong> R$ ${venda.valor}</p>
          <p><strong>Entrada:</strong> R$ ${venda.valorEntrada}</p>
          <p><strong>Parcelas:</strong> ${venda.parcelas}x de R$ ${venda.valorParcela.toFixed(2)}</p>
          <p><strong>Vencimento:</strong> ${venda.pagoAvista ? 'À vista' : dayjs(venda.vencimento).format('DD/MM/YYYY')}</p>
          <p><strong>Próxima parcela:</strong> R$ ${venda.parcelasDetalhes ? obterProximaParcela(venda.parcelasDetalhes)?.toFixed(2) : '-'}</p>
          <p><strong>Status:</strong> ${venda.atrasado ? 'Em atraso' : 'Em dia'}</p>

          ${venda.parcelasDetalhes ? `
            <div style="margin-top: 10px;">
              <p><strong>Parcelas detalhadas:</strong></p>
              <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
                <thead>
                  <tr>
                    <th>Nº</th>
                    <th>Valor</th>
                    <th>Vencimento</th>
                    <th>Pago</th>
                    <th>Data de Pagamento</th>
                  </tr>
                </thead>
                <tbody>
                  ${venda.parcelasDetalhes.map((parcela: any) => {
                    const valorFormatado = (() => {
                      if (typeof parcela.valorParcela === 'number') {
                        return parcela.valorParcela.toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        });
                      }

                      const partes = parcela.valorParcela
                        ?.toString()
                        .replace(/[^\d+.,-]/g, '')
                        .split('+');

                      if (partes.length === 2) {
                        const v1 = parseFloat(partes[0].replace(',', '.'));
                        const v2 = parseFloat(partes[1].replace(',', '.'));
                        return `(${v1.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} + ${v2.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
                      }

                      const v = parseFloat(
                        parcela.valorParcela
                          ?.toString()
                          .replace(/[^\d.,-]/g, '')
                          .replace(',', '.')
                      );

                      return v.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      });
                    })();

                    const corLinha = parcela.valorParcela?.toString().includes('(') ? 'red' : 'black';

                    return `
                      <tr style="color: ${corLinha};">
                        <td>${parcela.numero ?? '-'}</td>
                        <td>R$ ${valorFormatado}</td>
                        <td>${parcela.vencimento ? dayjs(parcela.vencimento).format('DD/MM/YY') : '-'}</td>
                        <td>${parcela.paga ? 'Sim' : '-'}</td>
                        <td>${parcela.paga && parcela.dataPagamento ? dayjs(parcela.dataPagamento).format('DD/MM/YY') : '-'}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
        </div>
      </body>
    </html>
  `;

  try {
    const { uri } = await Print.printToFileAsync({ html });
    const novoCaminho = `${FileSystem.documentDirectory}${nomeArquivo}.pdf`;
    await FileSystem.moveAsync({ from: uri, to: novoCaminho });
    await Sharing.shareAsync(novoCaminho);
  } catch (error) {
    console.error("Erro ao gerar ou compartilhar PDF:", error);
    alert("Erro ao gerar ou compartilhar o PDF.");
  }
};




const excluirVenda = () => {
  if (!vendaEditando) return;

  Alert.alert(
    'Confirmar exclusão',
    `Tem certeza que deseja excluir a venda do cliente ${vendaEditando.nomeCliente}?`,
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${API_BASE}/vendas/${vendaEditando.talao}`, {
              method: 'DELETE',
            });

            if (!response.ok) {
              throw new Error('Erro ao excluir venda no backend.');
            }

            setVendasCliente((vendasAnteriores) =>
              vendasAnteriores.filter((v) => v.talao !== vendaEditando.talao)
            );

            setVendaEditando(null);
            alert('Venda excluída com sucesso!');
          } catch (error) {
            console.error(error);
            alert('Erro ao excluir a venda.');
          }
        },
      },
    ]
  );
};




  
const abrirResetarParcelas = () => {
  setParcelasSelecionadas([]); // limpa seleção anterior
  setModalResetParcelasVisible(true);
};

function ajustarDiaMes(data: Date, diaOriginal: number): Date {
  const ano = data.getFullYear();
  const mes = data.getMonth();

  // Último dia do mês
  const ultimoDiaMes = new Date(ano, mes + 1, 0).getDate();

  // Se o dia original for maior que o último dia do mês, usa o último dia do mês
  const diaAjustado = Math.min(diaOriginal, ultimoDiaMes);

  const novaData = new Date(ano, mes, diaAjustado);

  return novaData;
}

function calcularVencimentoParcelas(index: number, proxVencimento: string): Date {
  const [ano, mes, dia] = proxVencimento.split('-').map(Number);
  const dataBase = new Date(ano, mes - 1 + index, 1); // dia 1 + soma de meses

  const ultimoDia = new Date(dataBase.getFullYear(), dataBase.getMonth() + 1, 0).getDate();
  const diaFinal = Math.min(dia, ultimoDia); // ajusta apenas se não existir no mês

  return new Date(dataBase.getFullYear(), dataBase.getMonth(), diaFinal);
}

const confirmarResetarParcelas = () => {
  if (!vendaEditando) return;

  const qtdParcelas = Number(vendaEditando.parcelas) || 0;
  const dataInicial = new Date(vendaEditando.proxvencimento);
  const valorParcela = vendaEditando.valorParcela;

  // Clona as parcelas atuais
  let novasParcelas = [...(vendaEditando.parcelasDetalhes || [])];

  // Ajusta o tamanho do array conforme qtdParcelas
  if (novasParcelas.length < qtdParcelas) {
    // Adiciona novas parcelas se aumentou
    while (novasParcelas.length < qtdParcelas) {
      const index = novasParcelas.length;
      const novaData = new Date(dataInicial);
      novaData.setMonth(dataInicial.getMonth() + index);

      novasParcelas.push({
        numero: index + 1,
        paga: false,
        valorParcela,
        vencimento: novaData.toISOString().split("T")[0],
        dataPagamento: "pendente",
      });
    }
  } else if (novasParcelas.length > qtdParcelas) {
    // Remove parcelas extras se diminuiu
    novasParcelas = novasParcelas.slice(0, qtdParcelas);
  }

  // Reseta apenas parcelas selecionadas existentes
  parcelasSelecionadas.forEach(index => {
  if (index < novasParcelas.length) {
    const novaData = calcularVencimentoParcelas(index, vendaEditando.proxvencimento);

    novasParcelas[index] = {
      numero: index + 1,
      paga: false,
      valorParcela,
      vencimento: novaData.toISOString().split("T")[0],
      dataPagamento: "pendente",
    };
  }
});

  setVendaEditando({
    ...vendaEditando,
    parcelasDetalhes: novasParcelas,
    vencimento: novasParcelas[0]?.vencimento || vendaEditando.vencimento,
    finalizada: false,
  });

  fetch(`${API_BASE}/vendas/parcelas/reset`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      talao: vendaEditando.talao,
      parcelasDetalhes: novasParcelas,
    }),
  }).catch(console.error);

  setModalResetParcelasVisible(false);
  setParcelasSelecionadas([]); // limpa seleção após reset
};



  
  
const parseValorFlexivel = (valor: string | number): number => {
  if (typeof valor === 'number') return valor;

  if (typeof valor === 'string') {
    // Pega conteúdo dentro de parênteses se existir
    const matchParenteses = valor.match(/\(([^)]+)\)/);
    let conteudo = matchParenteses ? matchParenteses[1] : valor;

    // Troca vírgula por ponto e remove caracteres que não sejam dígitos, ponto, + ou -
    conteudo = conteudo
      .replace(/,/g, '.')
      .replace(/[^\d.+-]/g, '')
      .trim();

    // Quebra pelo "+" e soma
    const partes = conteudo.split('+').map(p => {
      const num = parseFloat(p.trim());
      return isNaN(num) ? 0 : num;
    });

    return partes.reduce((acc, cur) => acc + cur, 0);
  }

  return 0;
};


  

const calcularTotalAtrasado = (vendas: Venda[]) => {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0); // evita problema de hora
  const primeiroDiaMesAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1);

  return vendas.reduce((total, venda) => {
    if (!venda.parcelasDetalhes?.length) return total;

    const totalVenda = venda.parcelasDetalhes.reduce((subtotal, parcela) => {
      const dataParcela = new Date(parcela.vencimento);
      dataParcela.setHours(0, 0, 0, 0);

      // Se não está paga e venceu antes de hoje → já é atraso
      if (!parcela.paga && dataParcela < hoje) {
        // Se quiser somar o valor inteiro, use:
        const valor = parseValorFlexivel1(parcela.valorParcela);
        return subtotal + valor;

        // Se quiser só o "extra" quando for do mês atual com "+", use lógica separada:
        // if (dataParcela < primeiroDiaMesAtual) {
        //   return subtotal + parseValorFlexivel(parcela.valorParcela);
        // } else {
        //   const partes = String(parcela.valorParcela).split('+');
        //   if (partes.length > 1) {
        //     return subtotal + parseValorFlexivel(partes[1]);
        //   }
        // }
      }

      return subtotal;
    }, 0);

    return total + totalVenda;
  }, 0);
};




const parseValorFlexivel1 = (valor: string | number): number => {
  if (typeof valor === 'number') return valor;
  const limpo = valor.replace('R$', '').replace(',', '.').trim();
  const partes = limpo.split('+');
  const soma = partes.reduce((acc, v) => acc + parseFloat(v.trim()), 0);
  return isNaN(soma) ? 0 : soma;
};





  
  

const calcularTotalMesAtual = (vendas: Venda[]) => {
  const agora = new Date();
  const mesAtual = agora.getMonth();
  const anoAtual = agora.getFullYear();

  return vendas.reduce((total, venda) => {
    if (!venda.parcelasDetalhes) return total;

    return total + venda.parcelasDetalhes.reduce((subtotal, parcela) => {
      const data = new Date(parcela.vencimento);
      if (isNaN(data.getTime())) return subtotal;

      // só soma se for do mês atual, do ano atual e ainda não paga
      if (
        data.getMonth() === mesAtual &&
        data.getFullYear() === anoAtual &&
        parcela.paga === false &&
        parcela.valorParcela != null
      ) {
        return subtotal + parseValorFlexivel(parcela.valorParcela);
      }
      return subtotal;
    }, 0);
  }, 0);
};

function calcularValor(valorParcela: string | number | null) {
  if (valorParcela == null) return 0;

  // Remove espaços e parênteses
  const valorStr = String(valorParcela).replace(/\s+/g, '').replace(/[()]/g, '');

  if (valorStr.includes('+')) {
    return valorStr
      .split('+')
      .reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
  }

  return parseFloat(valorStr) || 0;
}


const calcularTotalMesAtual1 = (vendas: Venda[]) => { const hoje = dayjs().tz('America/Sao_Paulo'); const mesAtual = hoje.month() + 1; const anoAtual = hoje.year(); return vendas.reduce((total, venda) => { if (!venda.parcelasDetalhes) return total; return total + venda.parcelasDetalhes.reduce((subtotal, parcela) => { const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo'); if (vencimento.month() + 1 === mesAtual && vencimento.year() === anoAtual) { return subtotal + calcularValor(parcela.valorParcela); } return subtotal; }, 0); }, 0); };

const totalMesAtual1 = useMemo(() => {
  return calcularTotalMesAtual1(vendas);
}, [vendas]);


useEffect(() => {
  const total = calcularTotalMesAtual(vendasCliente);
  setTotalAtual(total);
}, [vendasCliente]);

useEffect(() => {
  const total = calcularTotalMesAtual1(vendasCliente);
  setTotalAtual(total);
}, [vendasCliente]);



const totalMesAtual = useMemo(() => calcularTotalMesAtual(vendas), [vendas]);

  const marcarComoAtrasado = async (talao: string, atrasado: boolean) => {
    // Atualiza imediatamente o estado local para refletir a mudança
    setVendasCliente((vendas) =>
      vendas.map((venda) =>
        venda.talao === talao ? { ...venda, atrasado } : venda
      )
    );
  
    try {
      // Realiza a atualização no backend
      await atualizarStatusVenda(talao, atrasado);
    } catch (error) {
      console.error('Erro ao atualizar status:');
    }
  };
  
  const atualizarStatusVenda = async (talao: string, atrasado: boolean) => {
    try {
      const response = await fetch(`${API_BASE}/vendas`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ talao, atrasado }), 
      });
  
      if (!response.ok) {
        throw new Error(`Erro ao atualizar status: ${response.status}`);
      }
    } catch (error) {
      console.error('Erro ao atualizar status:');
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

    const filtrarClientes = (texto: string) => {
  setBusca(texto);

  if (texto.trim() === '') {
    setClientesFiltrados(clientes); // Mostrar todos se a busca estiver vazia
    setClientesAgrupados(agruparClientesPorBairro(clientes));
    return;
  }

  const buscaLower = texto.toLowerCase();

  // 🔎 Busca por nome ou telefone
  let filtrados = clientes.filter(cliente =>
    cliente.nome.toLowerCase().includes(buscaLower) ||
    cliente.telefone?.toLowerCase().includes(buscaLower)
  );

  // 🔎 Se não encontrar, tenta buscar pelo talão (parcial ou total)
  if (filtrados.length === 0) {
    const vendaEncontrada = vendas.find(v =>
      v.talao && v.talao.toString().includes(texto.trim())
    );

    if (vendaEncontrada) {
      const clienteRelacionado = clientes.find(
        c => c.id === vendaEncontrada.idCliente
      );
      if (clienteRelacionado) {
        filtrados = [clienteRelacionado];
      }
    }
  }

  // Atualiza tanto os filtrados quanto os agrupados
  setClientesFiltrados(filtrados);
  setClientesAgrupados(agruparClientesPorBairro(filtrados));
}



  const carregarClientes = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/clientes`);
      const data = await response.json();
       const dadosAgrupados = agruparClientesPorBairro(data);
        setClientesAgrupados(dadosAgrupados);
        setClientes(data);
        setClientesFiltrados(data);
        setMostrarClientes(true);
    } catch (error) {
      alert('Erro ao buscar clientes');
    } finally {
      setLoading(false);
    }
  };
  
  


  useEffect(() => {
  const buscarVendas = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/vendas`);
      const data = await response.json();
       


      const verificarAtraso = (venda: Venda) => {
        const dataVencimento = new Date(venda.vencimento);
        const dataAtual = new Date();
        return dataVencimento < dataAtual;
      };

      // Para todas as vendas
const todasVendas = [
  ...(data.vendas?.vendas || []).map((v: Venda) => ({ ...v, finalizada: false })),
  ...(data.finalizados?.vendas || []).map((v: Venda) => ({ ...v, finalizada: true })),
];

// Aplica status de atraso
const vendasComStatus = todasVendas.map((venda: Venda) => ({
  ...venda,
  atrasado: typeof venda.atrasado === 'boolean' ? venda.atrasado : verificarAtraso(venda),
}));

setVendas(vendasComStatus);

    } catch (error) {
      console.error('Erro ao buscar vendas:', error);
    } finally {
      setLoading(false);
    }
  };

  buscarVendas();
}, []);

function extrairNumero(valor: string | number): number {
  if (typeof valor === 'number') return valor;
  // extrai só números e sinais de +, depois soma tudo
  const partes = valor
    .replace(/[^\d+.,]/g, '')  // remove tudo que não for dígito, +, ponto ou vírgula
    .split('+')
    .map(p => parseFloat(p.replace(',', '.')) || 0);
  return partes.reduce((acc, cur) => acc + cur, 0);
}
  
 const obterProximaParcela = (parcelasDetalhes?: ParcelaDetalhe[]): number | null => {
  if (!parcelasDetalhes) return null;

  const proximaParcela = parcelasDetalhes.find((parcela) => !parcela.paga);
  if (!proximaParcela) return null;

  // Usa a função extrairNumero para obter o valor corretamente
  const valorNumero = extrairNumero(proximaParcela.valorParcela);

  return valorNumero;
};

  const carregarVendasCliente = async (idCliente: string) => {
  setLoading(true);
  try {
    const response = await fetch(
      `${API_BASE}/vendas?idCliente=${encodeURIComponent(idCliente)}`
    );
    const data = await response.json();

    // Extrai apenas as vendas do cliente
    const vendasAtivas = data.vendas?.vendas || [];
    const vendasFinalizadas = data.finalizados?.vendas || [];

    const todasVendas = [
  ...(vendasAtivas.map((v: Venda) => ({ ...v, finalizada: false })) || []),
  ...(vendasFinalizadas.map((v: Venda) => ({ ...v, finalizada: true })) || []),
];

const vendasComStatus = todasVendas.map((venda: Venda) => ({
  ...venda,
  atrasado: typeof venda.atrasado === 'boolean' ? venda.atrasado : verificarAtraso(venda),
}));

setVendasCliente(vendasComStatus);
  } catch (error) {
    alert("Erro ao buscar vendas do cliente");
    console.error(error);
  } finally {
    setLoading(false);
  }
};
  

  

  const salvarEdicao = async () => {
    if (vendaEditando) {
      try {
        const response = await fetch(`${API_BASE}/vendas/`, {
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
          await carregarVendasCliente(vendaEditando.idCliente);
          setVendaEditando(null); // Limpa a edição após salvar
        } else {
          console.error('Erro ao atualizar venda:', response.statusText);
        }
      } catch (error) {
        console.error('Erro ao enviar dados para a API:', error);
      }
    }
  };


  
 const vendasFiltrada = vendas.filter((venda) => {
  const categoriaOk = categoriaSelecionada ? venda.categoria === categoriaSelecionada : true;
  const statusOk = filtroFinalizadas ? venda.finalizada : !venda.finalizada;
  return categoriaOk && statusOk;
});

const limparNumero = (valor: string): number => {
  if (!valor) return 0;

  // Remove R$, espaços e pontos de milhar e troca vírgula por ponto decimal
  const valorLimpo = valor
    .replace(/[^\d,.-]/g, '') // remove tudo exceto dígitos, vírgula, ponto e traço
    .replace(/\./g, '')       // remove pontos (milhar)
    .replace(',', '.');       // troca vírgula por ponto (decimal)

  return parseFloat(valorLimpo) || 0;
};

  const atualizarValorParcela = (
  valorTotal: string, 
  parcelas: string, 
  entrada: string, 
  desconto: string
): number => {
  const valorNum = limparNumero(valorTotal);
  const parcelasNum = parseInt(parcelas, 10) || 0;
  const entradaNum = limparNumero(entrada);
  const descontoNum = limparNumero(desconto);

  if (parcelasNum > 0) {
    return (valorNum - entradaNum - descontoNum) / parcelasNum;
  }

  return 0;
};

 const filtrarVendas = (venda: Venda) => {
  const statusOk = filtroFinalizadas
    ? venda.pagoAvista || venda.finalizada
    : !(venda.pagoAvista || venda.finalizada);

  const categoriaOk = categoriaSelecionada
    ? venda.categoria === categoriaSelecionada
    : true;

  return statusOk && categoriaOk;
};
  const vendasFiltradas = vendasCliente.filter(filtrarVendas);

  const vendasOrdenadas = [...vendasFiltradas].sort((a, b) => {
  // Se for pagamento à vista (pagoAvista), pode tratar para sempre no fim ou no início
  if (a.pagoAvista && !b.pagoAvista) return 1;  // à vista sempre no final
  if (!a.pagoAvista && b.pagoAvista) return -1;
  
  

  return new Date(a.vencimento).getTime() - new Date(b.vencimento).getTime();

});
  

  const renderEditarVenda = () => {
      if (!vendaEditando) return null;
  
      return (

      
        <ScrollView style={styles.container}>
        <Modal isVisible={modalVisible}>
  <View style={styles.modalContent}>
    <Text style={styles.modalTitle}>Informe o valor pago</Text>
    <TextInput
      style={styles.input}
      placeholder="Valor pago"
      keyboardType="numeric"
      value={valorPago}
      onChangeText={setValorPago}

      
    />

   <Modal isVisible={modalValorPagoVisible} onBackdropPress={() => setModalValorPagoVisible(false)}>
  <View style={styles.modalContent}>
    <Text style={styles.modalTitle}>Informe o valor pago</Text>
    <TextInput
      style={styles.input}
      placeholder="Valor pago"
      keyboardType="numeric"
      value={valorPago}
      onChangeText={setValorPago}
    />
    {/* Confirmar e cancelar */}
    <View style={styles.modalButtons}>
      <TouchableOpacity
        style={styles.botaoc}
        onPress={() => {
          const valorConvertido = parseFloat(valorPago.replace(',', '.'));
          if (!isNaN(valorConvertido)) {
            confirmarPagamento(valorConvertido);
            setModalValorPagoVisible(false);
          } else {
            Alert.alert('Erro', 'Digite um valor válido.');
          }
        }}
      >
        <Text style={styles.botaoTexto}>Confirmar</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.botaoCancelar}
        onPress={() => setModalValorPagoVisible(false)}
      >
        <Text style={styles.botaoTexto}>Cancelar</Text>
      </TouchableOpacity>
    </View>
  </View>
</Modal>





    <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text>{vencimentoFinal ? `pagamento: ${dayjs(vencimentoFinal).format('DD/MM/YY')}` : 'Selecione a data de pagamento'}</Text>
        </TouchableOpacity>
    <View style={styles.modalButtons}>
      <TouchableOpacity style={styles.botaoc} onPress={() => {
    const valorConvertido = parseFloat(valorPago.replace(',', '.'));
    if (!isNaN(valorConvertido)) {
      confirmarPagamento(valorConvertido);
    } else {
      Alert.alert('Erro', 'Digite um valor válido.');
    }
  }}>
        <Text style={styles.botaoTexto}>Confirmar</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.botaoCancelar} onPress={() => setModalVisible(false)}>
        <Text style={styles.botaoTexto}>Cancelar</Text>
      </TouchableOpacity>
    </View>
    
        {showDatePicker && (
          <DateTimePicker
            value={new Date()}
            mode="date"
            display="default"
            onChange={handleDateChange}
          />
        )}
  </View>
</Modal>



<Modal
  isVisible={modalResetParcelasVisible}
  onBackdropPress={() => setModalResetParcelasVisible(false)}
  onBackButtonPress={() => setModalResetParcelasVisible(false)}
>
  <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 10 }}>
    <Text style={{ fontWeight: 'bold', fontSize: 18, marginBottom: 10 }}>
        Selecionar parcelas para resetar
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 15 }}>
        <Switch value={selectAll} onValueChange={toggleSelectAll} />
        <Text style={{ marginLeft: 10, fontWeight: 'bold' }}>Selecionar todas</Text>
      </View>

      <ScrollView style={{ maxHeight: 300 }}>
        {parcelas.map((parcela, index) => (
          <View
            key={index}
            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}
          >
            <Switch
              value={parcelasSelecionadas.includes(index)}
              onValueChange={() => {
                setParcelasSelecionadas((prev) =>
                  prev.includes(index)
                    ? prev.filter((i) => i !== index)
                    : [...prev, index]
                );
              }}
            />
            <Text style={{ marginLeft: 10 }}>
              Parcela {parcela.numero} – Venc.: {dayjs(parcela.vencimento).format('DD/MM/YY')}
            </Text>
          </View>
        ))}
      </ScrollView>

    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
      <TouchableOpacity onPress={() => setModalResetParcelasVisible(false)}>
        <Text style={{ color: 'red' }}>Cancelar</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={confirmarResetarParcelas}>
        <Text style={{ color: 'green' }}>Confirmar</Text>
      </TouchableOpacity>
    </View>
  </View>
</Modal>
          <Text style={styles.title}>Editar Venda</Text>
          
          <Text style={styles.label}>Titulo:</Text>
  <TextInput
    style={styles.input}
    placeholder="titulo"
    value={vendaEditando.titulo}
    onChangeText={(text) => setVendaEditando({ ...vendaEditando, titulo: text })}
  />
          <Text style={styles.label}>Produto:</Text>
          <View style={{ marginBottom: 10 }}>
  {vendaEditando?.produto?.map((produto, index) => (
    <View 
      key={index} 
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5,
        padding: 8,

      }}
    >
      
      <TextInput
        style={[styles.input, { flex: 1, marginRight: 8 }]}
        placeholder={`Produto ${index + 1}`}
        value={produto}
        onChangeText={(text) => {
          const novosProdutos = [...vendaEditando.produto];
          novosProdutos[index] = text;
          setVendaEditando({ ...vendaEditando, produto: novosProdutos });
        }}
      />
      {index > 0 && (
        <TouchableOpacity onPress={() => {
          const novosProdutos = vendaEditando.produto.filter((_, i) => i !== index);
          setVendaEditando({ ...vendaEditando, produto: novosProdutos });
        }} style={styles.botaoRemover}>
          <Text style={styles.botaoTextoRemover}>✕</Text>
        </TouchableOpacity>
      )}
      {index === vendaEditando.produto.length - 1 && (
        <TouchableOpacity onPress={() => {
          setVendaEditando({ ...vendaEditando, produto: [...vendaEditando.produto, ''] });
        }} style={styles.botaoAdicionar}>
          <Text style={styles.botaoTextoAdicionar}>+</Text>
        </TouchableOpacity>
      )}
    </View>
  ))}
</View>

<Text style={styles.label}>Desconto:</Text>
  <TextInput
    style={styles.input}
    placeholder="desconto"
    keyboardType="numeric"
    value={vendaEditando.desconto}
    onChangeText={(text) => {
        const novoDesconto = text;

  // Calcula o novo valor da parcela usando os dados atuais e o desconto novo
  const novoValorParcela = atualizarValorParcela(
    vendaEditando.valor,         // valor total
    vendaEditando.parcelas,      // número de parcelas
    vendaEditando.valorEntrada,       // valor de entrada
    novoDesconto                 // novo desconto
  );
      setVendaEditando({ 
    ...vendaEditando, 
    desconto: novoDesconto, 
    valorParcela: novoValorParcela 
  });
    }}
  />

            <Text style={styles.label}>Valor:</Text>
  <TextInput
    style={styles.input}
    placeholder="Valor"
    keyboardType="numeric"
    value={vendaEditando.valor}
    onChangeText={(text) => {
      const novoValor = text;
      const novoValorParcela = atualizarValorParcela(

        
    novoValor,
    vendaEditando.parcelas,
    vendaEditando.valorEntrada,
    vendaEditando.desconto
  );

  setVendaEditando({ 
    ...vendaEditando, 
    valor: novoValor, 
    valorParcela: novoValorParcela 
  });
    }}
  />
  <Text style={styles.label}>Entrada:</Text>
          <TextInput
    style={styles.input}
    placeholder="Valor"
    keyboardType="numeric"
    value={vendaEditando.valorEntrada}
    onChangeText={(text) => {
  const novaEntrada = text;
  const novoValorParcela = atualizarValorParcela(
    vendaEditando.valor,
    vendaEditando.parcelas,
    novaEntrada,
    vendaEditando.desconto
  );
  setVendaEditando({
    ...vendaEditando,
    valorEntrada: novaEntrada,
    valorParcela: novoValorParcela,
  });
    }}
/>
<Text style={styles.label}>N:</Text>
          <TextInput
            style={styles.input}
            placeholder="Número"
            value={vendaEditando.number}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, number: text })}
          />
          <Text style={styles.label}>Talão:</Text>
          <TextInput
            style={styles.input}
            placeholder="Talão"
            value={vendaEditando.talao}
            onChangeText={(text) => setVendaEditando({ ...vendaEditando, talao: text })}
          />
           
          <Text style={styles.label}>Parcelas:</Text>
          <TextInput
            style={styles.input}
            placeholder="Parcelas"
            keyboardType="numeric"
            value={vendaEditando.parcelas}
             onChangeText={(text) => {
  const novoNumeroParcelas = text;
  const novoValorParcela = atualizarValorParcela(
    vendaEditando.valor,
    novoNumeroParcelas,
    vendaEditando.valorEntrada,
    vendaEditando.desconto
  );
  setVendaEditando({
    ...vendaEditando,
    parcelas: novoNumeroParcelas,
    valorParcela: novoValorParcela,
  });
}}
            
          />
          <Text style={styles.label}>Data de compra:</Text>
          <TextInput
            style={styles.input}
            placeholder="Data"
            value={dayjs(vendaEditando.data).format('DD/MM/YY')}
            editable={false}
          />
          <Text style={styles.label}>Vencimento:</Text>
          <TextInput
            style={styles.input}
            placeholder="Vencimento"
            value={dayjs(vendaEditando.vencimento).format('DD/MM/YY')}
            editable={false}
          />
          
  
          <Text style={styles.parcelaInfo}>
            Valor de cada parcela: R$ {vendaEditando.valorParcela.toFixed(2)}
          </Text>
          {vendaEditando?.parcelasDetalhes?.map((parcela, index) => (
  <View key={index} style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 5 }}>
   <Text style={{ marginLeft: 7 }}>
  P {parcela.numero} - R$ {
    (() => {
      const partes = parcela.valorParcela
        ?.toString()
        .replace(/[^\d+.,-]/g, '') // mantém números, ponto, vírgula, + e sinal
        .split('+');

      if (partes.length === 2) {
        const valor1 = parseFloat(partes[0].replace(',', '.'));
        const valor2 = parseFloat(partes[1].replace(',', '.'));
        return `(${valor1.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} + ${valor2.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })})`;
      } else {
        const valor = parseFloat(
          parcela.valorParcela
            ?.toString()
            .replace(/[^\d.,-]/g, '')
            .replace(',', '.')
        );
        return valor.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
      }
    })()
  } = {extrairNumero(parcela.valorParcela).toFixed(2)} - V: {dayjs(parcela.vencimento).format('DD/MM/YY')} -{' '}
  {parcela.paga ? `Paga em ${dayjs(parcela.dataPagamento).format('DD/MM/YY') || 'data desconhecida'}` : 'P'}
</Text>
    <Switch
  value={parcela.paga}
  onValueChange={() => abrirModalPagamento(parcela)}
  trackColor={{ false: '#ccc', true: 'green' }} // trilha cinza e verde
  thumbColor={parcela.paga ? 'green' : '#f4f3f4'} // bolinha verde ou clara
/>
  </View>
  
))}
            

          <TouchableOpacity style={styles.botao} onPress={salvarEdicao}>
            <Text style={styles.botaoTexto}>Salvar Alterações</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoR} onPress={abrirResetarParcelas}>
  <Text style={styles.botaoTexto}>Resetar Parcelas</Text>
</TouchableOpacity>
<TouchableOpacity style={styles.botao1} onPress={() => excluirVenda()}>
            <Text style={styles.botaoTexto}>Excluir</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botaoCancelar} onPress={() => setVendaEditando(null)}>
            <Text style={styles.botaoTexto}>Cancelar</Text>
          </TouchableOpacity>
        </ScrollView>
      );
    };


  if (vendaEditando) {
    return renderEditarVenda();
  }


  if (clienteSelecionado) {
    return (
      <View style={styles.container}>
        
      {/* Botão que abre modal */}
      <TouchableOpacity
        style={styles.botao}
        onPress={() => setModalVisible(true)}
      >
        <Text style={{ color: "white" }}>Gerar PDF</Text>
      </TouchableOpacity>

      {/* Modal para digitar o nome */}
      <Modal
  isVisible={modalVisible}
  animationIn="slideInUp" // ou outro tipo de animação
  animationOut="slideOutDown"
  onBackdropPress={() => setModalVisible(false)}
  onBackButtonPress={() => setModalVisible(false)}
>
        
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Nome do PDF</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite o nome do arquivo"
              value={nomeArquivo}
              onChangeText={setNomeArquivo}
              autoFocus
            />
            <View style={styles.buttons}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.botao, { backgroundColor: "#aaa" }]}
              >
                <Text>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
  onPress={async () => {
  await gerarPDF(nomeArquivo.trim() || "relatorio-vendas", categoriaSelecionada);
  setModalVisible(false);
}}
  style={styles.botao}
>
  <Text style={{ color: "white" }}>Confirmar</Text>
</TouchableOpacity>
            </View>
          
        </View>
      </Modal>
    <Text style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>    
  Em atraso: R$ {calcularTotalAtrasado(vendasFiltradas).toFixed(2)}
</Text>
        <Text style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 10 }}>    
  Total para este mês: R$ {calcularTotalMesAtual(vendasFiltradas).toFixed(2)}
</Text>

{modalRenomearVisivel && (
  <Modal
  isVisible={modalRenomearVisivel}
  onBackdropPress={() => setModalRenomearVisivel(false)}
  animationIn="slideInUp"
  animationOut="slideOutDown"
  useNativeDriver
  backdropOpacity={0.5}
>
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', }}>
      <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 10, width: '80%' }}>
        <Text style={{ marginBottom: 10, fontWeight: 'bold' }}>Nome do arquivo PDF:</Text>
        <TextInput
          value={nomeArquivo}
          onChangeText={setNomeArquivo}
          placeholder="Ex: venda-cliente-julho"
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
              if (!vendaSelecionadaParaPDF || !clienteSelecionado?.nome) return;
              await gerarPDFVendaUnicaComNome(
                vendaSelecionadaParaPDF,
                clienteSelecionado.nome,
                nomeArquivo.trim() || 'venda'
              );
              setModalRenomearVisivel(false);
              setNomeArquivo('');
              setVendaSelecionadaParaPDF(null);
            }}
            style={{ backgroundColor: 'green', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 5 }}
          >
            <Text style={{ color: '#fff' }}>Confirmar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
)}
        {loading ? (
          <ActivityIndicator size="large" color="#007BFF" />
        ) : vendasCliente.length > 0 ? (
          <FlatList
  data={vendasOrdenadas}
  keyExtractor={(item, index) => index.toString()}
  renderItem={({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => setVendaEditando(item)}>
      
      {/* Cabeçalho com título e aviãozinho */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={styles.nome}>
          {Array.isArray(item.titulo) ? item.titulo.join(', ') : item.titulo}
        </Text>
        <TouchableOpacity
  onPress={() => {
    setVendaSelecionadaParaPDF(item); // armazena a venda clicada
    setModalRenomearVisivel(true);    // abre o modal
  }}
>
  <Ionicons name="send" size={20} color="#000" />
</TouchableOpacity>
      </View>

      <Text>Valor: R$ {item.valor}</Text>
      <Text>Entrada: R$ {item.valorEntrada}</Text>
      <Text>Parcelas: {item.parcelas}x de R$ {item.valorParcela.toFixed(2)}</Text>
      <Text>
        Vencimento: {item.pagoAvista
          ? 'À vista'
          : dayjs(item.vencimento).format('DD/MM/YYYY')}
      </Text>
      {!item.finalizada && item.parcelasDetalhes && (
        <Text>Próxima parcela: R$ {obterProximaParcela(item.parcelasDetalhes)?.toFixed(2)}</Text>
      )}
      <Text>Data: {new Date(item.data).toLocaleDateString()}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
        <Text style={{ marginRight: 10 }}>Status:</Text>
        <Text
          style={{
            color: item.finalizada ? 'green' : item.atrasado ? 'red' : 'green',
            fontWeight: 'bold',
            marginRight: 5,
          }}
        >
          {item.finalizada ? 'Finalizada' : item.atrasado ? 'Em atraso' : 'Em dia'}
        </Text>

        {!filtroFinalizadas && (
  <Switch
    value={!!item.atrasado}
    onValueChange={(valor) => {
      marcarComoAtrasado(item.talao, valor);
      setVendasCliente((vendas) =>
        vendas.map((venda) =>
          venda.talao === item.talao ? { ...venda, atrasado: valor } : venda
        )
      );
    }}
    trackColor={{ false: 'green', true: 'red' }}
    thumbColor={item.atrasado ? 'red' : 'green'}
    style={{ transform: [{ scaleX: -1 }] }} // <- aqui inverte o lado do botão
  />
)}

      </View>
    </TouchableOpacity>
  )}
  ListEmptyComponent={
    <Text style={{ textAlign: 'center', marginTop: 20 }}>
      Nenhuma venda registrada.
    </Text>
  }
/>

)
 : (      
          <Text style={{ textAlign: 'center', marginTop: 20 }}>Nenhuma venda registrada.</Text>
        )}

        <TouchableOpacity
          onPress={() => {
            setClienteSelecionado(null);
            setVendasCliente([]);
          }}
          style={styles.botaoCancelar}
        >
          <Text style={styles.botaoTexto}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
    <View style={{ marginTop: 10, paddingHorizontal: 10 }}>
  {/* Total do mês */}
  <Text style={{ fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 }}>
    Total do mês:  
    <Text style={{ color: '#DAA520' }}>
  {' '}
  {ocultarValores
    ? '-- -- --'
    : `R$ ${totalMesAtual1.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`}
</Text>
  </Text>

  {/* Totais por categoria em linha */}
  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
    {categorias.map((categoria) => {
      const totalCategoria = calcularTotalPorCategoria(vendas, categoria);

      const abreviacoes: Record<string, string> = {
        "Roupas": "RP",
        "Eletrônicos": "ELE",
        "Cama, mesa e banho": "CMB",

      };

      const cores: Record<string, string> = {
        "Cama, mesa e banho": "#F99AAA",
        "Roupas": "#E57D90",
        "Eletrônicos": "#F1889B",
      };

      const sigla = abreviacoes[categoria] || categoria;
      const cor = cores[categoria] || '#ccc';

      return (
        <View
          key={categoria}
          style={{
            backgroundColor: cor,
            borderRadius: 8,
            paddingVertical: 1,
            paddingHorizontal: 12,
            marginHorizontal: 2,
            flex: 1,
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#000' }}>{sigla}</Text>
          
          <Text style={{ fontSize: 13, color: '#000' }}>
  {ocultarValores 
    ? '•••••' 
    : `R$ ${totalCategoria.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
</Text>
        </View>
      );
    })}
  </View>
</View>

    <TouchableOpacity style={styles.botaoPDF} onPress={gerarPDFAgrupadoPorBairro}>
      
  <Text style={styles.botaoPDF1}>PDF MÊS</Text>
</TouchableOpacity>

<View style={{ position: 'absolute', top: 10, left: 20 }}>
  <TouchableOpacity onPress={() => setOcultarValores(!ocultarValores)}>
    <Ionicons
      name={ocultarValores ? "eye-off-outline" : "eye-outline"}
      size={26}
      color="#333"
    />
  </TouchableOpacity>
</View>
    



      
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 10 }}>
  <TouchableOpacity 
    style={[styles.botaoFiltro, !filtroFinalizadas && styles.botaoFiltroAtivo]}
    onPress={() => setFiltroFinalizadas(false)}>
    <Text style={styles.botaoTextoFiltro}>Em andamento</Text>
  </TouchableOpacity>
  <TouchableOpacity 
    style={[styles.botaoFiltro, filtroFinalizadas && styles.botaoFiltroAtivo]}
    onPress={() => setFiltroFinalizadas(true)}>
    <Text style={styles.botaoTextoFiltro}>Finalizadas</Text>
  </TouchableOpacity>
  
</View>

<View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
   <TouchableOpacity
    style={[
      styles.botaoFiltro,
      categoriaSelecionada === '' && styles.botaoFiltroAtivo
    ]}
    onPress={() => setCategoriaSelecionada('')} // vazio = sem filtro
  >
    <Text style={styles.botaoTextoFiltro}>Todos</Text>
  </TouchableOpacity>
  {categorias.map((categoria) => (
    <TouchableOpacity
      key={categoria}
      style={[
        styles.botaoFiltro,
        categoriaSelecionada === categoria && styles.botaoFiltroAtivo
      ]}
      onPress={() => setCategoriaSelecionada(categoria)}
    >
      <Text style={styles.botaoTextoFiltro}>{categoria}</Text>
    </TouchableOpacity>
  ))}
</View>
<View style={styles.buscaContainer}>
            <Ionicons name="search" size={20} color="#000" style={{ marginRight: 8 }} />
            <TextInput
  placeholder="Buscar por nome ou Talão"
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
            {(clientesAgrupados[bairro] || [])
  .filter(cliente => bairroFiltro === '' || cliente.bairro === bairroFiltro)
  .map((cliente, index) => (
              <TouchableOpacity
                key={index}
                style={styles.card}
                onPress={async () => {
                  setClienteSelecionado(cliente);
                  await carregarVendasCliente(cliente.id);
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
inputBusca: {
      flex: 1,
      height: 40,
      
    },
    bairroTitulo: {
      fontSize: 20,
      fontWeight: 'bold',
      marginBottom: 5,
      backgroundColor: '#fdd4e6',   // Destaque para o título do bairro
      padding: 8,
      borderRadius: 5,
    },
label: {
  fontWeight: 'bold',
  fontSize: 16,
  marginBottom: 4,
  color: '#333',
},
  subtitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 10,
  },
  parcelaInfo: {
    fontSize: 16,
    marginBottom: 10,
    fontWeight: 'bold',
    color: '#333',
  },
  botao1: {
    backgroundColor: '#9B683E',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  botao: {
    backgroundColor: '#DAA520',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  botaoR: {
    backgroundColor: '#dcba93',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  botaoc: {
    backgroundColor: '#28a745',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 50,
    alignItems: 'center',
  },
  botaoCancelar: {
    backgroundColor: '#ccc',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 50,
    alignItems: 'center',
  },
  botaoTexto: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  botaoAdicionar: {
    backgroundColor: '#DAA520',
    padding: 8,
    borderRadius: 8,
    marginLeft: 5,
  },
  botaoRemover: {
    backgroundColor: '#9b683e',
    padding: 8,
    borderRadius: 8,
    marginLeft: 5,
  },
  botaoTextoAdicionar: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  botaoTextoRemover: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  botaoPDF: {
    backgroundColor: '#28a745',
     position: 'absolute',
  top: 10,
  right: 10,
  color: '#DAA520',   // cor do texto (azul padrão iOS)
  fontSize: 20,
  
    
    margin: 5,
    
    borderRadius: 28,
    alignItems: 'center',
  
  fontWeight: 'bold',
 
  },
 botaoPDF1: {
  backgroundColor: '#fff',
  position: 'absolute',
  right: 10,
  color: '#DAA520',   // cor do texto (azul padrão iOS)
  fontSize: 16,
  fontWeight: 'bold',
  borderRadius: 8,
},
  botaoFiltro: {
    flex: 1,
    padding: 10,
    margin: 5,
    backgroundColor: '#ccc',
    borderRadius: 8,
    alignItems: 'center',
  },
  botaoFiltroAtivo: {
    backgroundColor: '#fdd4e6',
  },
  botaoTextoFiltro: {
    color: '#000',
    fontWeight: 'bold',
    
    
  },
  modalContent: {
  backgroundColor: '#fff',
  padding: 20,
  borderRadius: 10,
  justifyContent: 'center',
  alignItems: 'center',
},
bairroContainer: {
      width: '100%',       // Ocupa toda a largura da tela
      paddingHorizontal: 10,
      
      marginBottom: 10,
    },
modalTitle: {
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 15,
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

modalButtons: {
  flexDirection: 'row',
  justifyContent: 'space-around',
  marginTop: 20,
},

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 8,
    
    
  },
 
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },

});
function setVendaAtual(arg0: (vendaAtual: any) => any) {
  throw new Error('Function not implemented.');
}

function setPdfUri(novoCaminho: string) {
  throw new Error('Function not implemented.');
}

function verificarAtraso(venda: Venda): any {
  throw new Error('Function not implemented.');
}

