import express from 'express';
import { readFile } from 'fs/promises';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import path from 'path';
import { fileURLToPath } from 'url';
import fsSync from 'fs'; 
import fs from 'fs/promises';


dayjs.extend(utc);
dayjs.extend(timezone);

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ------------------ Funções utilitárias ------------------ //

function calcularValor(valorParcela) {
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

function parseValorFlexivel(valor) {
  if (valor == null) return 0;
  const valorStr = String(valor).replace(/\s+/g, '');

  if (valorStr.includes('+')) {
    return valorStr
      .split('+')
      .reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
  }

  return parseFloat(valorStr) || 0;
}

// 🔹 Converte para formato YYYY-MM-DD no fuso de SP
function toLocalYMD(data) {
  return dayjs(data).tz('America/Sao_Paulo').format('YYYY-MM-DD');
}

const vendasFilePath = path.join(__dirname, 'vendas.json');
const finalizadosFilePath = path.join(__dirname, 'finalizados.json');

async function carregarTodasVendas() {
  try {
    const [vendasDataRaw, finalizadosDataRaw] = await Promise.all([
      fs.readFile(vendasFilePath, 'utf8'),
      fs.readFile(finalizadosFilePath, 'utf8')
    ]);

    const vendasData = JSON.parse(vendasDataRaw);
    const finalizadosData = JSON.parse(finalizadosDataRaw);

    return [...(vendasData.vendas || []), ...(finalizadosData.vendas || [])];
  } catch (error) {
    console.error('Erro ao carregar vendas:', error);
    return [];
  }
}

// ------------------ Cálculos ------------------ //

// 🔹 Total do mês (todas as parcelas do mês atual)
async function calcularTotalMesAtual() {
  const todasVendas = await carregarTodasVendas();

  const hoje = dayjs().tz('America/Sao_Paulo');
  const mesAtual = hoje.month() + 1;
  const anoAtual = hoje.year();

  let total = 0;

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo');
      if (vencimento.month() + 1 === mesAtual && vencimento.year() === anoAtual) {
        total += calcularValor(parcela.valorParcela);
      }
    });
  });

  return total;
}

// 🔹 Total recebido, falta receber e total do mês
async function calcularRecebimentosMes() {
  const todasVendas = await carregarTodasVendas();

  const hoje = dayjs().tz('America/Sao_Paulo');
  const mesAtual = hoje.month() + 1;
  const anoAtual = hoje.year();

  let faltaReceber = 0;
  let totalMes = 0;

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo');
      if (vencimento.month() + 1 === mesAtual && vencimento.year() === anoAtual) {
        const valor = calcularValor(parcela.valorParcela);
        totalMes += valor;
        if (!parcela.paga) {
          faltaReceber += valor;
        }
      }
    });
  });

  const jaRecebido = totalMes - faltaReceber;

  return {
    totalMesAtual: totalMes.toFixed(2),
    faltaReceberMes: faltaReceber.toFixed(2),
    jaRecebidoMes: jaRecebido.toFixed(2),
  };
}

// 🔹 Entradas do dia (baseado em valorEntrada)
function calcularTotalEntradasDia(vendas, categoriaSelecionada) {
  const hojeYMD = toLocalYMD(new Date());
  if (!hojeYMD) return 0;

  return vendas.reduce((total, venda) => {
    if (
      categoriaSelecionada &&
      categoriaSelecionada !== "Todos" &&
      venda.categoria !== categoriaSelecionada
    ) {
      return total;
    }

    const vendaYMD = toLocalYMD(venda.data);
    if (!vendaYMD || vendaYMD !== hojeYMD) return total;

    return total + parseValorFlexivel(venda.valorEntrada || 0);
  }, 0);
}

// 🔹 Entradas do mês (baseado em valorEntrada)
function calcularTotalEntradasMes(vendas, categoriaSelecionada) {
  const hoje = dayjs().tz("America/Sao_Paulo");
  const mesAtual = hoje.month() + 1;
  const anoAtual = hoje.year();

  return vendas.reduce((total, venda) => {
    if (
      categoriaSelecionada &&
      categoriaSelecionada !== "Todos" &&
      venda.categoria !== categoriaSelecionada
    ) {
      return total;
    }

    const dataVenda = dayjs(venda.data).tz("America/Sao_Paulo");
    if (!dataVenda.isValid() || dataVenda.month() + 1 !== mesAtual || dataVenda.year() !== anoAtual) {
      return total;
    }

    return total + parseValorFlexivel(venda.valorEntrada || 0);
  }, 0);
}

// 🔹 Total do dia (todas parcelas que vencem hoje)
async function calcularTotalDiaAtual() {
  const todasVendas = await carregarTodasVendas();

  const hoje = dayjs().tz('America/Sao_Paulo');
  const dia = hoje.date();
  const mes = hoje.month() + 1;
  const ano = hoje.year();

  let total = 0;

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo');
      if (vencimento.date() === dia && vencimento.month() + 1 === mes && vencimento.year() === ano) {
        total += calcularValor(parcela.valorParcela);
      }
    });
  });

  return total.toFixed(2);
}

// 🔹 Total recebido do dia atual (somente parcelas pagas hoje)
async function calcularTotalRecebidoDiaAtual() {
  const todasVendas = await carregarTodasVendas();

  const hoje = dayjs().tz('America/Sao_Paulo');
  const dia = hoje.date();
  const mes = hoje.month() + 1;
  const ano = hoje.year();

  let total = 0;

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      if (!parcela.paga || !parcela.dataPagamento) return;

      const dataPag = dayjs(parcela.dataPagamento).tz('America/Sao_Paulo');
      if (dataPag.date() === dia && dataPag.month() + 1 === mes && dataPag.year() === ano) {
        total += calcularValor(parcela.valorParcela);
      }
    });
  });

  return total.toFixed(2);
}

// ------------------ Rotas ------------------ //

app.get('/resumo-financeiro', async (req, res) => {
  try {
    const todasVendas = await carregarTodasVendas();

    const { totalMesAtual, faltaReceberMes, jaRecebidoMes } = await calcularRecebimentosMes();
    const totalDiaAtual = await calcularTotalDiaAtual();
    const totalRecebidoDiaAtual = await calcularTotalRecebidoDiaAtual();
    const entradasDoDia = calcularTotalEntradasDia(todasVendas);
    const entradasDoMes = calcularTotalEntradasMes(todasVendas);

    // Data e hora atual de São Paulo
    const dataHoraAtualSP = dayjs().tz('America/Sao_Paulo').format('YYYY-MM-DD HH:mm:ss');

    res.json({
      totalMesAtual,
      faltaReceberMes,
      jaRecebidoMes,
      totalDiaAtual,
      totalRecebidoDiaAtual,
      entradasDoDia,
      entradasDoMes,
      dataHoraAtualSP // <-- adiciona aqui
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao calcular resumo financeiro' });
  }
});

// ------------------ Inicialização ------------------ //
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
