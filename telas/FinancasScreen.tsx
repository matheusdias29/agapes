import React, { useEffect, useState } from 'react';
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


type Parcela = {
  dataPagamento: any;
  vencimento: string;
  valorParcela: string | number;
  paga: boolean;
  numero: string;
};

type Venda = {
  nomeCliente: string;
  idCliente: any;
  valorEntrada: string;
  categoria: string;
  data: string;
  numero: string;
  talao: string;
  number: string;
  parcelasDetalhes?: ParcelaDetalhe[];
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

const categorias = ['Todos', 'Cama, mesa e banho', 'Roupas', 'Eletrônicos'];


const parseValorFlexivel = (valor: string | number): number => {
  if (typeof valor === 'number') return valor;

  if (typeof valor === 'string') {
    const parte = valor.split('+')[0].trim();

    // Se tem vírgula e ponto: assume formato BR ("1.234,56")
    if (parte.includes('.') && parte.includes(',')) {
      const normalizado = parte.replace(/\./g, '').replace(',', '.');
      const convertido = parseFloat(normalizado);
      return isNaN(convertido) ? 0 : convertido;
    }

    // Se só tem vírgula: formato BR ("1234,56")
    if (parte.includes(',') && !parte.includes('.')) {
      const convertido = parseFloat(parte.replace(',', '.'));
      return isNaN(convertido) ? 0 : convertido;
    }

    // Se só tem ponto ou número puro: assume padrão americano
    const convertido = parseFloat(parte);
    return isNaN(convertido) ? 0 : convertido;
  }

  return 0;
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

      if (data.getMonth() === mesAtual && data.getFullYear() === anoAtual) {
        return subtotal + parseValorFlexivel(parcela.valorParcela);
      }
      return subtotal;
    }, 0);
  }, 0);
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
const calcularTotalDiaAtual = (
  vendas: Venda[],
  opts: { fallbackVencimentoSeSemDataPagamento?: boolean } = { fallbackVencimentoSeSemDataPagamento: false }
) => {
  const hojeYMD = toLocalYMD(new Date());
  if (!hojeYMD) return 0;

  return vendas.reduce((total, venda) => {
    if (!venda.parcelasDetalhes) return total;

    const somaParcela = venda.parcelasDetalhes.reduce((sub, parcela) => {
      // tenta data de pagamento primeiro
      let pagoYMD = toLocalYMD(parcela.dataPagamento);

      // fallback (opcional): se não houver dataPagamento, usa vencimento quando parcela.paga === true
      if (!pagoYMD && opts.fallbackVencimentoSeSemDataPagamento && parcela.paga) {
        pagoYMD = toLocalYMD(parcela.vencimento);
      }

      if (pagoYMD === hojeYMD) {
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
const [nomeArquivo, setNomeArquivo] = useState("relatorio-vendas");

  const gerarPDFAgrupadoPorBairroPorDia = async () => {
  const hoje = new Date();
  const hojeYMD = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;

  // Agrupa vendas por cliente, filtrando por categoria e parcela com vencimento no dia exato (hoje)
  const vendasPorCliente = vendas.reduce((acc, venda) => {
    if (categoriaSelecionadaa && venda.categoria !== categoriaSelecionadaa) return acc;

    const clienteId = venda.idCliente;
    if (!acc[clienteId]) acc[clienteId] = [];

    const parcelaHoje = venda.parcelasDetalhes?.find(p => {
      if (p.paga) return false;

      const vencimento = new Date(p.vencimento);
      if (isNaN(vencimento.getTime())) return false;

      const vencimentoYMD = `${vencimento.getFullYear()}-${String(vencimento.getMonth() + 1).padStart(2, '0')}-${String(vencimento.getDate()).padStart(2, '0')}`;

      return vencimentoYMD === hojeYMD;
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
        <h2>Relatório de Parcelas em Aberto por Bairro${categoriaSelecionadaa ? ` - Categoria: ${categoriaSelecionadaa}` : ''}</h2>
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
  
const [loading, setLoading] = useState(true);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
  const [sanfonaAtrasoAberta, setSanfonaAtrasoAberta] = useState(false);
  const [sanfonaFuturasAberta, setSanfonaFuturasAberta] = useState(false);
  
  useEffect(() => {
    const buscarVendas = async () => {
      try {
        const response = await fetch('https://srv847337.hstgr.cloud:3003/vendas');
        const data = await response.json();
        setVendas(data);
      } catch (error) {
        console.error('Erro ao buscar vendas:', error);
      } finally {
        setLoading(false);
      }
    };
    buscarVendas();
  }, []);

 const vendasFiltradas = categoriaSelecionada
  ? vendas.filter((v) => v.categoria && v.categoria === categoriaSelecionada)
  : vendas;

  

  const totaldiaAtual = calcularTotalDiaAtual(vendasFiltradas, { fallbackVencimentoSeSemDataPagamento: true });
  const totalMesAtual = calcularTotalMesAtual(vendasFiltradas);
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



  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resumo Financeiro</Text>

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
              
            </View>
          
        </View>
      </Modal>

      {loading ? (
        <ActivityIndicator size="large" color="#007BFF" />
      ) : (
        <>

        <View style={styles.card}>
  <Text style={styles.label}>Previsto para o ano seguinte</Text>
  <Text style={styles.value}>
    R$ {totalAnoSeguinte.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>

  <TouchableOpacity
    onPress={() => setSanfonaAnoSeguinteAberta(!sanfonaAnoSeguinteAberta)}
    style={styles.toggle}
  >
    <Text style={styles.toggleText}>
      {sanfonaAnoSeguinteAberta ? 'Esconder meses' : 'Mostrar por mês'}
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
            <Text style={styles.label}>Parcelas futuras (ano atual)</Text>
            <Text style={styles.value}>
              R$ {(totalFuturo || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Text>

            <TouchableOpacity
              onPress={() => setSanfonaFuturasAberta(!sanfonaFuturasAberta)}
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>
                {sanfonaFuturasAberta ? 'Esconder meses' : 'Mostrar por mês'}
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
  
  <Text style={styles.label}>Total do dia atual</Text>
  <Text style={styles.recebidoValue}>
    R$ {totaldiaAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>
<TouchableOpacity style={styles.botaoFiltro} onPress={() => gerarPDFAgrupadoPorBairroPorDia}>
        <Text style={styles.botaoFiltroAtivo}>Cancelar</Text>
      </TouchableOpacity>
  <Text style={styles.recebidoLabel}>Total do mês atual</Text>
  <Text style={styles.recebidoValue}>
    R$ {totalMesAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>


</View>


           <View style={styles.card}>
  
  <Text style={styles.label}>Total já recebido</Text>
  <Text style={styles.recebidoValue}>
    R$ {totalRecebidoMesAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>

  <Text style={styles.recebidoLabel}>Entradas</Text>
  <Text style={styles.recebidoValue}>
  R$ {totalEntradasMesAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
</Text>

  <Text style={styles.faltandoLabel}>Falta receber</Text>
<Text style={styles.faltandoValue}>
  R$ {totalFaltandoMesAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
</Text>
</View>

         

          <View style={styles.card}>
            <Text style={styles.label}>Total em atraso</Text>
            <Text style={styles.value}>
              R$ {totalAtrasoAnoAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Text>

            <TouchableOpacity
              onPress={() => setSanfonaAtrasoAberta(!sanfonaAtrasoAberta)}
              style={styles.toggle}
            >
              <Text style={styles.toggleText}>
                {sanfonaAtrasoAberta ? 'Esconder meses' : 'Mostrar por mês'}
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
              <Text style={styles.labelInadimplente}>Inadimplente (Ano Anterior)</Text>
  <Text style={styles.valueInadimplente}>
    R$ {totalInadimplenteAnoAnterior.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
  </Text>

  <TouchableOpacity
    onPress={() => setSanfonaInadimplenteAberta(!sanfonaInadimplenteAberta)}
    style={styles.toggle}
  >
    <Text style={styles.toggleTextI}>
      {sanfonaInadimplenteAberta ? 'Esconder meses' : 'Mostrar por mês'}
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
});

export default FinancasScreen;
