import React, { useState, useEffect } from "react";
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import dayjs from "dayjs";
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { API_BASE } from "../utils/api";

interface CategoriaValores {
  total: string;
  recebido: string;
  faltaReceber: string;
  faltaPagar: string;
}

type Venda = {
  vencimento: string | number | Date;
  nomeCliente: string;
  idCliente: any;
  valorEntrada: string;
  categoria: string;
  data: string;
  numero: string;
  talao: string;
  number: string;
  parcelasDetalhes?: ParcelaDetalhe[];
  atrasado: boolean;
};

interface ParcelaDetalhe {
  valorParcela: number | string;
  numero: number;
  paga: boolean;
  vencimento: string;
  dataPagamento: string; 
  
}

interface Cliente {
  id: string;
  nome: string;
  obs: string;
  telefone: string;
  bairro: string;
  indicadorId?: string;
}

interface ResumoFinanceiro {
  totalMesAtual: string;
  faltaReceberMes: string;
  jaRecebidoMes: string;
  faltaPagarMes: string;
  totalDiaAtual: string;
  totalRecebidoDiaAtual: {
    [key: string]: string;  // Agora é um objeto com categoria e valor recebido do dia
  };
  entradasDoDia: string;
  entradasDoMes: string;
  totaisPorCategoria: {
    [key: string]: CategoriaValores;
  };
  totaisPorCategoriaDia: {
    [key: string]: number; // Total do dia por categoria
  };
  dataHoraAtualSP: string;
}

const categorias = ["Todos", "Roupas", "Eletrônicos", "Cama, mesa e banho"];

export default function ResumoVendasScreen() {
  const [ocultarValores, setOcultarValores] = useState<boolean>(false);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string>("Todos");
  const [loading, setLoading] = useState<boolean>(false);
  const [resumo, setResumo] = useState<ResumoFinanceiro | null>(null);
  const [vendas, setVendas] = useState<Venda[]>([]);
const [clientes, setClientes] = useState<Cliente[]>([]);
const [loadingPDF, setLoadingPDF] = useState(false);
const [categoriaSelecionadaa, setCategoriaSelecionadaa] = useState('');

  const fetchResumo = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/resumo-financeiro`);
      const data: ResumoFinanceiro = await response.json();
      setResumo(data);
    } catch (error) {
      console.error("Erro ao buscar resumo financeiro:", error);
    } finally {
      setLoading(false);
    }
  };


  
    
  

  useEffect(() => {
    fetchResumo();
  }, []);

  const formatarBR = (valor: string) =>
    Number(valor).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Função para calcular o valor do total do dia, dependendo da categoria selecionada
  const getTotalDiaAtualPorCategoria = () => {
    if (categoriaSelecionada === "Todos") {
      return resumo?.totalDiaAtual || "0,00";
    } else {
      return resumo?.totaisPorCategoriaDia[categoriaSelecionada] || "0,00";
    }
  };

  // Função para calcular o total recebido do dia atual, dependendo da categoria selecionada
  const getTotalRecebidoDiaAtualPorCategoria = () => {
  if (categoriaSelecionada === "Todos") {
    // Aqui estamos pegando o total geral diretamente do JSON da resposta
    return resumo?.totalRecebidoDiaAtual["Total Geral"] || "0,00";
  } else {
    // Para categorias específicas, retorna o valor específico
    return resumo?.totalRecebidoDiaAtual[categoriaSelecionada] || "0,00";
  }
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

const formatarValorParcela = (valor: number | string) => {
  const num = parseValorFlexivel(valor);
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};


const gerarPDFAoClicar = async () => {
  setLoadingPDF(true);

  try {
    // 1️⃣ Buscar vendas
    const responseVendas = await fetch(`${API_BASE}/vendas`);
    const dataVendas = await responseVendas.json();

    const verificarAtraso = (venda: Venda) => {
      const dataVencimento = new Date(venda.vencimento);
      const dataAtual = new Date();
      return dataVencimento < dataAtual;
    };

    const todasVendas = [
      ...(dataVendas.vendas?.vendas || []).map((v: Venda) => ({ ...v, finalizada: false })),
      ...(dataVendas.finalizados?.vendas || []).map((v: Venda) => ({ ...v, finalizada: true })),
    ];

    const vendasComStatus = todasVendas.map((venda: Venda) => ({
      ...venda,
      atrasado: typeof venda.atrasado === 'boolean' ? venda.atrasado : verificarAtraso(venda),
    }));

    // 2️⃣ Buscar clientes
    const responseClientes = await fetch(`${API_BASE}/clientes`);
    const dataClientes = await responseClientes.json();

    // ✅ Só agora chamamos a função de gerar PDF com os dados carregados
    await gerarPDFAgrupadoPorBairroPorDia(vendasComStatus, dataClientes);

  } catch (error) {
    console.error('Erro ao gerar PDF:', error);
  } finally {
    // 3️⃣ Limpar vendas e clientes do estado
    setVendas([]);
    setClientes([]);
    setLoadingPDF(false);
  }
};



  const gerarPDFAgrupadoPorBairroPorDia = async (vendasParam: Venda[], clientesParam: Cliente[]) => {
  const vendas = vendasParam;
  const clientes = clientesParam;
  const hoje = new Date();
  const hojeDia = hoje.getDate();
  const hojeMes = hoje.getMonth();
  const hojeAno = hoje.getFullYear();

  const vendasPorCliente = vendas.reduce((acc, venda) => {
    if (categoriaSelecionadaa && venda.categoria !== categoriaSelecionadaa) return acc;

    const clienteId = venda.idCliente;
    if (!acc[clienteId]) acc[clienteId] = [];

    const parcelaHoje = venda.parcelasDetalhes?.find(p => {
      if (p.paga) return false;

      const vencimento = new Date(p.vencimento);
  const vencimentoDia = vencimento.getUTCDate();
  const vencimentoMes = vencimento.getUTCMonth();
  const vencimentoAno = vencimento.getUTCFullYear();

  return (
    vencimentoDia === hojeDia &&
    vencimentoMes === hojeMes &&
    vencimentoAno === hojeAno
  );
});
    if (parcelaHoje) {
      acc[clienteId].push({
        parcelaAtual: parcelaHoje,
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumo Financeiro</Text>

      <View style={{ position: "absolute", top: 20, right: 20 }}>
        <TouchableOpacity onPress={() => setOcultarValores(!ocultarValores)}>
          <Ionicons
            name={ocultarValores ? "eye-off-outline" : "eye-outline"}
            size={26}
            color="#333"
          />
        </TouchableOpacity>
      </View>

      {/* Filtros por categoria */}
      <View style={styles.filtros1}>
        {categorias.map((cat) => {
          const ativa =
            categoriaSelecionada === cat || (cat === "Todos" && !categoriaSelecionada);
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.botaoFiltro1, ativa && styles.botaoFiltroAtivo]}
              onPress={() => setCategoriaSelecionada(cat === "Todos" ? "Todos" : cat)}
            >
              <Text style={[styles.textoFiltro, ativa && styles.textoFiltroAtivo]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#007BFF" />
      ) : (
        resumo && (
          <>
            <View style={styles.card}>
  <Text style={styles.label}>Total do dia atual</Text>

  <View style={styles.row}>
    <Text style={styles.value}>
      {ocultarValores ? "•••••" : `R$ ${getTotalDiaAtualPorCategoria()}`}
    </Text>

    <TouchableOpacity
  style={styles.pdfButton}
  onPress={gerarPDFAoClicar}
  disabled={loadingPDF}
>
  {loadingPDF ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Ionicons name="document-text-outline" size={24} color="#fff" />
  )}
</TouchableOpacity>
  </View>

  <Text style={styles.recebidoLabel}>Total Recebido do Dia Atual</Text>
  <Text style={styles.value}>
    {ocultarValores ? "•••••" : `R$ ${getTotalRecebidoDiaAtualPorCategoria()}`}
  </Text>
</View>

            <View style={styles.card}>
              <Text style={styles.label}>Total do Mês Atual</Text>
              <Text style={styles.value}>
                {ocultarValores ? "•••••" : `R$ ${resumo.totalMesAtual}`}
              </Text>

              <Text style={styles.recebidoLabel}>Entradas do Dia</Text>
              <Text style={styles.value}>
                {ocultarValores ? "•••••" : `R$ ${resumo.entradasDoDia}`}
              </Text>

              <Text style={styles.recebidoLabel}>Entradas Do Mês</Text>
              <Text style={styles.value}>
                {ocultarValores ? "•••••" : `R$ ${resumo.entradasDoMes}`}
              </Text>
            </View>

            {/* Exibir os valores de "Total Já Recebido" e "Falta Receber" somente quando uma categoria específica for selecionada */}
            {categoriaSelecionada === "Todos" ? (
              <View style={styles.card}>
                <Text style={styles.label}>Total Já Recebido (Mês Atual)</Text>
                <Text style={styles.value}>
                  {ocultarValores
                    ? "•••••"
                    : `R$ ${resumo.jaRecebidoMes}`}
                </Text>

                <Text style={styles.faltandoLabel}>Falta Receber (Mês Atual)</Text>
                <Text style={styles.value}>
                  {ocultarValores
                    ? "•••••"
                    : `R$ ${resumo.faltaReceberMes}`}
                </Text>
              </View>
            ) : (
              // Quando uma categoria específica for selecionada
              resumo.totaisPorCategoria[categoriaSelecionada] && (
                <View style={styles.card}>
                  <Text style={styles.label}>Total Já Recebido ({categoriaSelecionada})</Text>
                  <Text style={styles.value}>
                    {ocultarValores
                      ? "•••••"
                      : `R$ ${resumo.totaisPorCategoria[categoriaSelecionada]?.recebido}`}
                  </Text>

                  <Text style={styles.faltandoLabel}>Falta Receber ({categoriaSelecionada})</Text>
                  <Text style={styles.value}>
                    {ocultarValores
                      ? "•••••"
                      : `R$ ${resumo.totaisPorCategoria[categoriaSelecionada]?.faltaReceber}`}
                  </Text>
                </View>
              )
            )}
          </>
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
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  marginBottom: 20,
  gap: 10,
},
  botaoFiltro: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#ccc",
    borderRadius: 6,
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
  botaoFiltro1: {
    padding: 10,
    backgroundColor: "#ddd",
    borderRadius: 10,
    flexBasis: "48%",
    alignItems: "center",
  },
  textoFiltro: {
    color: "#333",
  },
  textoFiltroAtivo: {
    color: "#fff",
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#fff",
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
  subLabel: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
  },
  value: {
    fontSize: 22,
    color: '#DAA520',
    marginTop: 10,
  },
  recebidoLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 10,
  },
  faltandoLabel: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 10,
  },
  row: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
},

pdfButton: {
  marginLeft: 10,
  backgroundColor: "#007BFF",
  padding: 8,
  borderRadius: 8,
},
});
