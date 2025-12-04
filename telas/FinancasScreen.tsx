import React, { useEffect, useState, useMemo  } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput
} from 'react-native';
import Collapsible from 'react-native-collapsible';
import dayjs from 'dayjs';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Modal from 'react-native-modal';
import { Ionicons } from '@expo/vector-icons';

import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { API_BASE } from '../utils/api';

dayjs.extend(utc);
dayjs.extend(timezone);


type Parcela = {
  dataPagamento: any;
  vencimento: string;
  valorParcela: string | number;
  paga: boolean;
  numero: string;
};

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

// Estrutura do resumo financeiro vindo da VPS
interface ResumoFinanceiro {
  totalMesAtual: string;
  faltaReceberMes: string;
  jaRecebidoMes: string;
  totalRecebidoDiaAtual?: { [key: string]: string };
  entradasDoDia?: string;
  entradasDoMes?: string;
  totaisPorCategoria?: Record<string, { total: string; faltaReceber: string; recebido: string }>;
  totaisPorCategoriaDia?: Record<string, string>;
  dataHoraAtualSP?: string;
  totalDiaAtual?: string;
}

const categorias = ['Todos', 'Cama, mesa e banho', 'Roupas', 'Eletrônicos'];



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



const calcularRecebidoNoMesAtualDeMesesAnteriores = (vendas: Venda[]) => {
  const hoje = new Date();
  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  let total = 0;

  vendas.forEach(venda => {
    if (venda.parcelasDetalhes && Array.isArray(venda.parcelasDetalhes)) {
      venda.parcelasDetalhes.forEach(parcela => {
        if (parcela.paga && parcela.dataPagamento && parcela.dataPagamento !== "pendente") {
          const dataPgto = new Date(parcela.dataPagamento);
          const dataVenc = new Date(parcela.vencimento);

          const venceuMesAnterior =
            dataVenc.getFullYear() < anoAtual ||
            (dataVenc.getFullYear() === anoAtual && dataVenc.getMonth() < mesAtual);

          const pagoNesteMes =
            dataPgto.getFullYear() === anoAtual &&
            dataPgto.getMonth() === mesAtual;

          if (pagoNesteMes && venceuMesAnterior) {
            total += parseValorFlexivel(parcela.valorParcela);
          }
        }
      });
    }
  });

  return total;
};




const toLocalYMD = (value: any): string | null => {
  if (value === null || value === undefined || value === '') return null;

  // timestamps numéricos (segundos ou ms)
  if (typeof value === 'number') {
    const ts = value < 1e12 ? value * 1000 : value; // segundos -> ms
    const d = new Date(ts);
    if (isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const s = String(value).trim();

  // formato "YYYY-MM-DD" puro -> evita problema de timezone
  const pureDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (pureDateMatch) {
    return `${pureDateMatch[1]}-${pureDateMatch[2]}-${pureDateMatch[3]}`;
  }

  // tenta criar Date e extrair componente local (usa hora local)
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// função robusta para total do dia atual
const calcularTotalDiaAtual = (vendas: Venda[]) => {
  const hoje = dayjs().tz('America/Sao_Paulo'); // hora de Brasília
  const hojeDia = hoje.date();
  const hojeMes = hoje.month();
  const hojeAno = hoje.year();

  return vendas.reduce((total, venda) => {
    if (!venda.parcelasDetalhes) return total;

    return total + venda.parcelasDetalhes.reduce((sub, parcela) => {
      if (!parcela.dataPagamento) return sub;

      const dataPagamento = dayjs(parcela.dataPagamento).tz('America/Sao_Paulo');

      if (
        dataPagamento.date() === hojeDia &&
        dataPagamento.month() === hojeMes &&
        dataPagamento.year() === hojeAno
      ) {
        return sub + parseValorFlexivel(parcela.valorParcela);
      }
      return sub;
    }, 0);
  }, 0);
};

const calcularReceberHoje = (vendas: Venda[]) => {
  const hoje = dayjs().tz('America/Sao_Paulo'); // hoje no horário de Brasília
  const hojeDia = hoje.date();
  const hojeMes = hoje.month();
  const hojeAno = hoje.year();

  return vendas.reduce((total, venda) => {
    if (!venda.parcelasDetalhes) return total;

    const somaParcela = venda.parcelasDetalhes.reduce((sub, parcela) => {
      const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo');

      if (
        vencimento.date() === hojeDia &&
        vencimento.month() === hojeMes &&
        vencimento.year() === hojeAno
      ) {
        return sub + parseValorFlexivel(parcela.valorParcela);
      }

      return sub;
    }, 0);

    return total + somaParcela;
  }, 0);
};

const calcularTotalAtrasoPorMesAtual = (vendas: Venda[]) => {
  const anoAtual = new Date().getFullYear();
  const resultado: { [mes: string]: { total: number; indiceMes: number } } = {};

  vendas.forEach((venda) => {
    venda.parcelasDetalhes?.forEach((parcela) => {
      const data = new Date(parcela.vencimento);
      if (isNaN(data.getTime())) return;

      const mes = data.getMonth();
      if (!parcela.paga && data.getFullYear() === anoAtual && data < new Date()) {
        const nomeMes = data.toLocaleString('pt-BR', { month: 'long' });
        const valor = parseValorFlexivel(parcela.valorParcela);
        if (!resultado[nomeMes]) {
          resultado[nomeMes] = { total: 0, indiceMes: mes };
        }
        resultado[nomeMes].total += valor;
      }
    });
  });

  return resultado;
};

const calcularTotalRecebidoMesAtual = (vendas: Venda[]) => {
  const agora = new Date();
  const mesAtual = agora.getMonth();
  const anoAtual = agora.getFullYear();

  return vendas.reduce((total, venda) => {
    if (!venda.parcelasDetalhes) return total;

    return total + venda.parcelasDetalhes.reduce((subtotal, parcela) => {
      const data = new Date(parcela.vencimento);
      if (isNaN(data.getTime())) return subtotal;

      if (parcela.paga && data.getMonth() === mesAtual && data.getFullYear() === anoAtual) {
        return subtotal + parseValorFlexivel(parcela.valorParcela);
      }
      return subtotal;
    }, 0);
  }, 0);
};

const calcularTotalentrada = (
  vendas: Venda[],
  categoriaSelecionada?: string
) => {
  const hojeYM = toLocalYMD(new Date())?.slice(0, 7); // "YYYY-MM"
  if (!hojeYM) return 0;

  return vendas.reduce((total, venda) => {
    // filtra pela categoria selecionada (se não for "Todos")
    if (categoriaSelecionada && categoriaSelecionada !== "Todos" && venda.categoria !== categoriaSelecionada) {
      return total;
    }

    const vendaYMD = toLocalYMD(venda.data);
    if (!vendaYMD || vendaYMD.slice(0, 7) !== hojeYM) return total;

    const valor = parseValorFlexivel(venda.valorEntrada || 0);
    return total + valor;
  }, 0);
};





const calcularParcelasAnoSeguintePorMes = (vendas: Venda[]) => {
  const anoSeguinte = new Date().getFullYear() + 1;
  const resultado: { [mes: string]: { total: number; indiceMes: number } } = {};

  vendas.forEach((venda) => {
    venda.parcelasDetalhes?.forEach((parcela) => {
      const data = new Date(parcela.vencimento);
      if (isNaN(data.getTime())) return;

      const mes = data.getMonth();
      if (!parcela.paga && data.getFullYear() === anoSeguinte) {
        const nomeMes = data.toLocaleString('pt-BR', { month: 'long' });
        const valor = parseValorFlexivel(parcela.valorParcela);
        if (!resultado[nomeMes]) {
          resultado[nomeMes] = { total: 0, indiceMes: mes };
        }
        resultado[nomeMes].total += valor;
      }
    });
  });

  return resultado;
};


const calcularTotalAtrasoAnoAnterior = (vendas: Venda[]) => {
  const anoAnterior = new Date().getFullYear() - 1;
  const hoje = new Date();

  return vendas.reduce((total, venda) => 
    total + (venda.parcelasDetalhes?.reduce((sub, parcela) => {
      const data = new Date(parcela.vencimento);
      if (!parcela || isNaN(data.getTime())) return sub;
      if (!parcela.paga && data.getFullYear() === anoAnterior && data < hoje) {
        return sub + parseValorFlexivel(parcela.valorParcela);
      }
      return sub;
    }, 0) ?? 0),
  0);
};

const calcularTotalInadimplenteAnoAnteriorPorMes = (vendas: Venda[]) => {
  const anoAnterior = new Date().getFullYear() - 1;
  const resultado: { [mes: string]: { total: number; indiceMes: number } } = {};

  vendas.forEach((venda) => {
    venda.parcelasDetalhes?.forEach((parcela) => {
      const data = new Date(parcela.vencimento);
      if (isNaN(data.getTime())) return;

      // Checa se é do ano anterior, parcela não paga e vencida (data < hoje)
      if (!parcela.paga && data.getFullYear() === anoAnterior && data < new Date()) {
        const mes = data.getMonth();
        const nomeMes = data.toLocaleString('pt-BR', { month: 'long' });
        const valor = parseValorFlexivel(parcela.valorParcela);

        if (!resultado[nomeMes]) {
          resultado[nomeMes] = { total: 0, indiceMes: mes };
        }
        resultado[nomeMes].total += valor;
      }
    });
  });

  return resultado;
};

const calcularParcelasFuturasPorMes = (vendas: Venda[]) => {
  const anoAtual = new Date().getFullYear();
  const resultado: { [mes: string]: { total: number; indiceMes: number } } = {};

  vendas.forEach((venda) => {
    venda.parcelasDetalhes?.forEach((parcela) => {
      const data = new Date(parcela.vencimento);
      if (isNaN(data.getTime())) return;

      const mes = data.getMonth();
      if (!parcela.paga && data.getFullYear() === anoAtual && data > new Date()) {
        const nomeMes = data.toLocaleString('pt-BR', { month: 'long' });
        const valor = parseValorFlexivel(parcela.valorParcela);
        if (!resultado[nomeMes]) {
          resultado[nomeMes] = { total: 0, indiceMes: mes };
        }
        resultado[nomeMes].total += valor;
      }
    });
  });

  return resultado;
};

const formatarValorParcela = (valor: number | string) => {
  const num = parseValorFlexivel(valor);
  return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};




  
  
const FinancasScreen = () => {

  const [vendas, setVendas] = useState<Venda[]>([]);
const [categoriaSelecionadaa, setCategoriaSelecionadaa] = useState('');
const [clientes, setClientes] = useState<Cliente[]>([]);
const [modalVisible, setModalVisible] = useState(false);
const [nomeArquivo, setNomeArquivo] = useState("");
const [resumo, setResumo] = useState<ResumoFinanceiro | null>(null);

  const totalMesAtual1 = useMemo(() => {
    return calcularTotalMesAtual1(vendas);
  }, [vendas]);

  // Buscar resumo financeiro da VPS (similar à tela Lançamentos)
  useEffect(() => {
    const buscarResumo = async () => {
      try {
        const response = await fetch(`${API_BASE}/resumo-financeiro`);
        const data = await response.json();
        setResumo(data);
      } catch (error) {
        console.error('Erro ao buscar resumo financeiro:', error);
      }
    };
    buscarResumo();
  }, []);

  const gerarPDFAgrupadoPorBairroPorDia = async () => {
  const hoje = new Date();
  const hojeDia = hoje.getDate();
  const hojeMes = hoje.getMonth();
  const hojeAno = hoje.getFullYear();

  const vendasPorCliente = vendas.reduce((acc, venda) => {
    if (categoriaSelecionada && venda.categoria !== categoriaSelecionada) return acc;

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

const gerarPDFAgrupadoPorBairroAtrasadasMes = async () => {
  const hoje = dayjs().tz("America/Sao_Paulo");
  const hojeDia = hoje.date();
  const hojeMes = hoje.month();
  const hojeAno = hoje.year();

  // Função para formatar valores corretamente
  const formatarValorParcela = (valor: any): string => {
    if (!valor) return "0,00";
    const valorStr = String(valor).trim();

    // Caso seja expressão entre parênteses, mantém como está
    if (valorStr.startsWith("(") && valorStr.endsWith(")")) return valorStr;

    const num = parseFloat(valorStr.replace(",", "."));
    if (isNaN(num)) return valorStr;
    return num.toFixed(2).replace(".", ",");
  };

  // Agrupa todas as parcelas atrasadas
  const parcelasAtrasadas = vendas.flatMap(venda => {
    if (categoriaSelecionada && venda.categoria !== categoriaSelecionada) return [];

    return venda.parcelasDetalhes
      ?.filter(p => {
        if (p.paga) return false;
        const venc = dayjs(p.vencimento).tz("America/Sao_Paulo");
        return venc.year() === hojeAno && venc.month() === hojeMes && venc.date() < hojeDia;
      })
      .map(p => ({
        parcelaAtual: p,
        totalParcelas: venda.parcelasDetalhes?.length || 0,
        Number: venda.number,
        talao: venda.talao,
        nomeCliente: venda.nomeCliente,
        idCliente: venda.idCliente,
        bairro: clientes.find(c => c.id === venda.idCliente)?.bairro || "",
        obs: clientes.find(c => c.id === venda.idCliente)?.obs || ""
      })) || [];
  });

  // Ordena todas as parcelas atrasadas por data de vencimento (do início do mês para o dia anterior)
  parcelasAtrasadas.sort((a, b) =>
    dayjs(a.parcelaAtual.vencimento).diff(dayjs(b.parcelaAtual.vencimento))
  );

  // Agrupa por bairro
  const bairros = Array.from(new Set(parcelasAtrasadas.map(p => p.bairro)));

  const htmlClientesAgrupados = bairros.map(bairro => {
    const linhas = parcelasAtrasadas
      .filter(p => p.bairro === bairro)
      .map(({ parcelaAtual, totalParcelas, Number, talao, nomeCliente, obs }) => `
        <tr style="color: red;">
          <td style="padding-left: 20px;">${nomeCliente}${obs?.trim() ? ` - ${obs}` : ''}</td>
          <td>${parcelaAtual.numero}/${totalParcelas}</td>
          <td>${Number}</td>
          <td>${talao}</td>
          <td>${formatarValorParcela(parcelaAtual.valorParcela)}</td>
          <td>${dayjs(parcelaAtual.vencimento).format("DD/MM")}</td>
        </tr>
      `)
      .join("");

    if (!linhas) return "";
    return `
      <tr style="background-color: #ddd; font-weight: bold;">
        <td colspan="6">${bairro}</td>
      </tr>
      ${linhas}
    `;
  }).join("");

  const html = `
    <html>
      <body style="font-family: Arial; padding: 20px;">
        <h2>Relatório de Parcelas Atrasadas do Mês (até ${hoje.subtract(1, "day").format("DD/MM")})</h2>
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
    console.error("Erro ao gerar ou compartilhar PDF:", error);
  }
};




  
const [loading, setLoading] = useState(true);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [sanfonaAtrasoAberta, setSanfonaAtrasoAberta] = useState(false);
  const [sanfonaFuturasAberta, setSanfonaFuturasAberta] = useState(false);
  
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

   useEffect(() => {
    const buscarClientes = async () => {
      try {
        const response = await fetch(`${API_BASE}/clientes`);
        const data = await response.json();
        setClientes(data);
      } catch (error) {
        console.error('Erro ao buscar clientes:', error);
      }
    };
    buscarClientes();
  }, []);

 const vendasFiltradas = categoriaSelecionada
  ? vendas.filter((v) => v.categoria && v.categoria === categoriaSelecionada)
  : vendas;

  
  const ReceberHoje = calcularReceberHoje(vendasFiltradas);
  const totaldiaAtual = calcularTotalDiaAtual(vendasFiltradas);
  const totaldiaAtualatrasados = calcularRecebidoNoMesAtualDeMesesAnteriores(vendasFiltradas);
  const totalMesAtual = calcularTotalMesAtual1(vendasFiltradas);
  const totalRecebidoMesAtual = calcularTotalRecebidoMesAtual(vendasFiltradas);
  const totalFaltandoMesAtual = totalMesAtual - totalRecebidoMesAtual;
  const atrasosPorMes = calcularTotalAtrasoPorMesAtual(vendasFiltradas);
  const totalAtrasoAnoAtual = Object.values(atrasosPorMes).reduce((a, b) => a + b.total, 0);
  const totalAnoAnterior = calcularTotalAtrasoAnoAnterior(vendasFiltradas);
  const futurasPorMes = calcularParcelasFuturasPorMes(vendasFiltradas);
  const totalFuturo = Object.values(futurasPorMes).reduce((a, b) => a + b.total, 0);

  const parcelasAnoSeguinte = calcularParcelasAnoSeguintePorMes(vendasFiltradas);
const totalAnoSeguinte = Object.values(parcelasAnoSeguinte).reduce((a, b) => a + b.total, 0);
const [sanfonaAnoSeguinteAberta, setSanfonaAnoSeguinteAberta] = useState(false);
const totalEntradasMesAtual = calcularTotalentrada(vendasFiltradas);
const inadimplentesAnoAnteriorPorMes = calcularTotalInadimplenteAnoAnteriorPorMes(vendas);
const totalInadimplenteAnoAnterior = Object.values(inadimplentesAnoAnteriorPorMes).reduce(
  (a, b) => a + b.total,
  0
);
const [sanfonaInadimplenteAberta, setSanfonaInadimplenteAberta] = useState(false);
const [ocultarValores, setOcultarValores] = useState(false);
const [loadingPDF, setLoadingPDF] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumo Financeiro</Text>

      <View style={{ position: 'absolute', top: 20, right: 20 }}>
  <TouchableOpacity onPress={() => setOcultarValores(!ocultarValores)}>
    <Ionicons
      name={ocultarValores ? "eye-off-outline" : "eye-outline"}
      size={26}
      color="#333"
    />
  </TouchableOpacity>
</View>

      {/* Filtros por categoria */}
     <View style={styles.filtros}>
  {categorias.map((cat) => {
    const ativa = categoriaSelecionada === cat || (cat === 'Todos' && !categoriaSelecionada);
    return (
      <TouchableOpacity
        key={cat}
        style={[styles.botaoFiltro, ativa && styles.botaoFiltroAtivo]}
        onPress={() => setCategoriaSelecionada(cat === 'Todos' ? null : cat)}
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
        <>

        <View style={styles.card}>
  <Text style={styles.label}>Previsto para o Ano Seguinte</Text>
 <Text style={styles.value}>
  {ocultarValores 
    ? '•••••' 
    : `R$ ${totalAnoSeguinte.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
</Text>

  <TouchableOpacity
    onPress={() => setSanfonaAnoSeguinteAberta(!sanfonaAnoSeguinteAberta)}
    style={styles.toggle}
  >
    <Text style={styles.toggleText}>
      {sanfonaAnoSeguinteAberta ? 'Esconder meses' : 'Mostrar por Mês'}
    </Text>
  </TouchableOpacity>

  <Collapsible collapsed={!sanfonaAnoSeguinteAberta}>
    {Object.entries(parcelasAnoSeguinte)
      .sort((a, b) => a[1].indiceMes - b[1].indiceMes)
      .map(([mes, dados]) => (
        <Text key={mes} style={styles.monthItem}>
  <Text style={styles.mesTexto}>
    {mes[0].toUpperCase() + mes.slice(1)}:
  </Text>{' '}
  <Text style={styles.valorTexto}>
    R$ {dados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>
</Text>
      ))}
  </Collapsible>
</View>

        <View style={styles.card}>
            <Text style={styles.label}>Parcelas Futuras (Ano Atual)</Text>
            <Text style={styles.value}>
  {ocultarValores 
    ? '•••••' 
    : `R$ ${totalFuturo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
</Text>

            <TouchableOpacity
              onPress={() => setSanfonaFuturasAberta(!sanfonaFuturasAberta)}
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>
                {sanfonaFuturasAberta ? 'Esconder meses' : 'Mostrar por Mês'}
              </Text>
            </TouchableOpacity>

            <Collapsible collapsed={!sanfonaFuturasAberta}>
              {Object.entries(futurasPorMes)
                .sort((a, b) => a[1].indiceMes - b[1].indiceMes)
                .map(([mes, dados]) => (
                  <Text key={mes} style={styles.monthItem}>
  <Text style={styles.mesTexto}>
    {mes[0].toUpperCase() + mes.slice(1)}:
  </Text>{' '}
  <Text style={styles.valorTexto}>
    R$ {dados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>
</Text>
                ))}
            </Collapsible>

          </View>


          
          <View style={styles.card}>
  
  <Text style={styles.label}>Total do Mês Atual</Text>
  <Text style={styles.value}>
  {ocultarValores 
    ? '•••••' 
    : (() => {
        if (categoriaSelecionada && resumo?.totaisPorCategoria?.[categoriaSelecionada]?.total) {
          return `R$ ${resumo.totaisPorCategoria[categoriaSelecionada].total}`;
        }
        if (resumo?.totalMesAtual) {
          return `R$ ${resumo.totalMesAtual}`;
        }
        return `R$ ${totalMesAtual1.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;
      })()}
</Text>

{/* Mostrar "Já Recebido" e "Falta Receber" vindos do resumo quando disponíveis */}
{resumo && (
  <>
    <Text style={styles.recebidoLabel}>Total Já Recebido (Mês Atual)</Text>
    <Text style={styles.recebidoValue}>
      {ocultarValores
        ? '•••••'
        : (() => {
            if (categoriaSelecionada && resumo?.totaisPorCategoria?.[categoriaSelecionada]?.recebido) {
              return `R$ ${resumo.totaisPorCategoria[categoriaSelecionada].recebido}`;
            }
            return `R$ ${resumo.jaRecebidoMes || '0,00'}`;
          })()}
    </Text>

    <Text style={styles.faltandoLabel}>Falta Receber (Mês Atual)</Text>
    <Text style={styles.faltandoValue}>
      {ocultarValores
        ? '•••••'
        : (() => {
            if (categoriaSelecionada && resumo?.totaisPorCategoria?.[categoriaSelecionada]?.faltaReceber) {
              return `R$ ${resumo.totaisPorCategoria[categoriaSelecionada].faltaReceber}`;
            }
            return `R$ ${resumo.faltaReceberMes || '0,00'}`;
          })()}
    </Text>
  </>
)}

<TouchableOpacity
  style={styles.pdfButton}
  onPress={gerarPDFAgrupadoPorBairroPorDia}
  disabled={loadingPDF} // evita clique duplo
>
  {loadingPDF ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Ionicons name="document-text-outline" size={24} color="#fff" />
  )}
</TouchableOpacity>
</View>

<View style={styles.card}>
  
  <Text style={styles.label}>Recebimetos Retroativos</Text>
  <Text style={styles.value}>
  {ocultarValores 
    ? '•••••' 
    : `R$ ${totaldiaAtualatrasados.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
</Text>


</View>
           

         

          <View style={styles.card}>
            <Text style={styles.label}>Total em Atraso (Ano Atual)</Text>
            <Text style={styles.value}>
  {ocultarValores 
    ? '•••••' 
    : `R$ ${totalAtrasoAnoAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
</Text>

            <TouchableOpacity
              onPress={() => setSanfonaAtrasoAberta(!sanfonaAtrasoAberta)}
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>
                {sanfonaAtrasoAberta ? 'Esconder meses' : 'Mostrar por Mês'}
              </Text>
            </TouchableOpacity>

            <Collapsible collapsed={!sanfonaAtrasoAberta}>
              {Object.entries(atrasosPorMes)
                .sort((a, b) => b[1].indiceMes - a[1].indiceMes)
                .map(([mes, dados]) => (
                  <Text key={mes} style={styles.monthItem}>
  <Text style={styles.mesTexto}>
    {mes[0].toUpperCase() + mes.slice(1)}:
  </Text>{' '}
  <Text style={styles.valorTexto}>
    R$ {dados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>
</Text>
                ))}
            </Collapsible>
          </View>

          

          <View style={styles.cardInadimplente}>
              <Text style={styles.labelInadimplente}>inadimplência (Ano Anterior)</Text>
  <Text style={styles.value}>
  {ocultarValores 
    ? '•••••' 
    : `R$ ${totalInadimplenteAnoAnterior.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
</Text>

  <TouchableOpacity
    onPress={() => setSanfonaInadimplenteAberta(!sanfonaInadimplenteAberta)}
    style={styles.toggle}
  >
    <Text style={styles.toggleTextI}>
      {sanfonaInadimplenteAberta ? 'Esconder meses' : 'Mostrar por Mês'}
    </Text>
  </TouchableOpacity>

  <Collapsible collapsed={!sanfonaInadimplenteAberta}>
    {Object.entries(inadimplentesAnoAnteriorPorMes)
      .sort((a, b) => a[1].indiceMes - b[1].indiceMes)
      .map(([mes, dados]) => (
        <Text key={mes} style={styles.monthItemI}>
          <Text style={styles.mesTextoI}>
            {mes[0].toUpperCase() + mes.slice(1)}:
          </Text>{' '}
          <Text style={styles.valorTexto}>
            R$ {dados.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </Text>
        </Text>
      ))}
  </Collapsible>

          </View>
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f0f8ff',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  filtros: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  justifyContent: 'space-between',
  marginBottom: 20,
  gap: 10,
},
botaoFiltro: {
  padding: 10,
  backgroundColor: '#ddd',
  borderRadius: 10,
  flexBasis: '48%',
  alignItems: 'center',
},
botaoFiltro1: {
  padding: 10,
  backgroundColor: '#fdd4e6',
  borderRadius: 10,
  flexBasis: '30%',
  alignItems: 'center',
},
botaoFiltroAtivo: {
  backgroundColor: '#fdd4e6',
},
textoFiltro: {
  color: '#000',
  fontWeight: '500',
},
textoFiltroAtivo: {
  color: '#fff',
},
  card: {
    backgroundColor: '#fef6e9',
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    
  },
  card1: {
    
    flexDirection: 'row',
  justifyContent: 'flex-end',
  alignItems: 'flex-start',
  padding: 10,
    
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  value: {
    fontSize: 22,
    color: '#DAA520',
    marginTop: 10,
  },
  valueT: {
    fontSize: 22,
    color: '#DAA520',
    marginTop: 10,
  },
  toggle: {
    marginTop: 10,
  },
  toggleText: {
    color: '#DAA520',
    fontSize: 16,
  },
  toggleTextI: {
    color: '#a00',
    fontSize: 16,
  },
  monthItem: {
    fontSize: 16,
    paddingVertical: 3,
    color: '#000',
    paddingLeft: 10,
  },
  monthItemI: {
    fontSize: 16,
    paddingVertical: 3,
    color: '#ffe6e6',
    paddingLeft: 10,
  },
   
  mesTexto: {
    color: '#DAA520', // azul, por exemplo
    fontWeight: 'bold',
  },

   mesTextoI: {
    color: '#a00', // azul, por exemplo
    fontWeight: 'bold',
  },
  valorTexto: {
    color: '#000', // verde, por exemplo
  },
  cardInadimplente: {
    backgroundColor: '#ffe6e6',
    borderRadius: 10,
    padding: 20,
    elevation: 3,
  },
  labelInadimplente: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#a00',
  },
  valueInadimplente: {
    fontSize: 22,
    color: '#a00',
    marginTop: 10,
  },
  recebidoLabel: {
  fontSize: 16,
  marginTop: 15,
  color: '#000',
  fontWeight: '600',
},
recebidoValue: {
  fontSize: 20,
  color: '#DAA520',
  marginTop: 5,
},
faltandoLabel: {
  fontSize: 16,
  marginTop: 15,
  color: '#000',
  fontWeight: '600',
},
faltandoValue: {
  fontSize: 20,
  color: '#9b683e',
  marginTop: 5,
},
modalContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 8,
    
    
  },
  modalTitle: {
  fontSize: 18,
  fontWeight: 'bold',
  marginBottom: 15,
},
input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  botao: {
    backgroundColor: '#DAA520',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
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

export default FinancasScreen;
