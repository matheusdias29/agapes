import https from 'https';
import fsSync from 'fs'; 
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';


dayjs.extend(utc);
dayjs.extend(timezone);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuração de SSL (Let's Encrypt) – habilita HTTPS se os certificados existirem
const CERT_KEY_PATH = '/etc/letsencrypt/live/srv847337.hstgr.cloud/privkey.pem';
const CERT_FULLCHAIN_PATH = '/etc/letsencrypt/live/srv847337.hstgr.cloud/fullchain.pem';
let httpsOptions = null;
try {
  if (fsSync.existsSync(CERT_KEY_PATH) && fsSync.existsSync(CERT_FULLCHAIN_PATH)) {
    httpsOptions = {
      key: fsSync.readFileSync(CERT_KEY_PATH),
      cert: fsSync.readFileSync(CERT_FULLCHAIN_PATH),
    };
    console.log('SSL habilitado: certificados carregados.');
  } else {
    console.log('SSL desabilitado: certificados não encontrados.');
  }
} catch (e) {
  console.log('SSL desabilitado: erro ao carregar certificados.', e?.message);
}

const app = express();
const port = 3003;

- app.use(express.json());
+ // Aumenta limites para uploads de imagens base64
+ app.use(express.json({ limit: '10mb' }));
+ app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Habilita CORS para chamadas do web (localhost:8082) e APK
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

const vendasFilePath = path.join(__dirname, 'vendas.json');
const produtosFilePath = path.join(__dirname, 'produtos.json');
const fotosDir = path.join(__dirname, 'produtos_fotos');
if (!fsSync.existsSync(fotosDir)) {
  fsSync.mkdirSync(fotosDir, { recursive: true });
}
app.use('/produtos_fotos', express.static(fotosDir));

// Função para verificar e atualizar o estado das vendas atrasadas
async function atualizarVendasAtrasadas() {
  try {
    const data = await fs.readFile(vendasFilePath, 'utf8');
    const json = JSON.parse(data);

    const hoje = new Date();

    json.vendas.forEach((venda) => {
      // Verifica se a venda foi paga à vista, evitando marcar como atrasada
      if (venda.pagoAvista) {
        venda.atrasado = false;
        return;
      }

      const dataVencimento = new Date(venda.vencimento);
      venda.atrasado = dataVencimento < hoje;
    });

    await fs.writeFile(vendasFilePath, JSON.stringify(json, null, 2), 'utf8');
    console.log('Vendas atualizadas com sucesso!');
  } catch (error) {
    console.error('Erro ao atualizar vendas atrasadas:', error);
  }
}

// Atualiza as vendas atrasadas de hora em hora
setInterval(atualizarVendasAtrasadas, 20 * 1 * 1000);

// Atualiza ao iniciar o servidor
atualizarVendasAtrasadas();

app.post('/save-cliente', async (req, res) => {
  const { nome, obs, telefone, bairro, endereço, indicadorId } = req.body;
  const filePath = path.join(__dirname, 'clientes.json');

  try {
    let clientes = [];
    try {
      const data = await fs.readFile(filePath, 'utf8');
      if (data) {
        clientes = JSON.parse(data);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }

    // Verifica se já existe cliente com o mesmo telefone ou nome
   

    const novoCliente = {
      id: uuidv4(), // Gera um ID único
      nome,
      obs,
      telefone,
      bairro,
      endereço,
      indicadorId
    };

    clientes.push(novoCliente);

    await fs.writeFile(filePath, JSON.stringify(clientes, null, 2));

    res.status(200).json({ mensagem: 'Cliente salvo com sucesso', cliente: novoCliente });
  } catch (error) {
    console.error('Erro ao salvar cliente:', error);
    res.status(500).json({ mensagem: 'Erro ao salvar cliente' });
  }
});


app.get('/clientes', async (req, res) => {
    const filePath = path.join(__dirname, 'clientes.json');
  
    try {
      const data = await fs.readFile(filePath, 'utf8');
      const clientes = data ? JSON.parse(data) : [];
      res.status(200).json(clientes); // <-- Retorna todos os clientes salvos
    } catch (error) {
      console.error('Erro ao ler clientes:', error);
      res.status(500).json({ mensagem: 'Erro ao ler clientes' });
    }
  });

// Produtos API
app.post('/produtos', async (req, res) => {
  try {
    const { nome, categoria, quantidade, fotoBase64, valor, variacoes } = req.body || {};
    if (!nome || !categoria || quantidade === undefined) {
      return res.status(400).json({ mensagem: 'Nome, categoria e quantidade são obrigatórios.' });
    }
    let produtos = [];
    try {
      const raw = await fs.readFile(produtosFilePath, 'utf8');
      produtos = raw ? JSON.parse(raw) : [];
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    const id = uuidv4();
    let foto = null;
    if (fotoBase64 && typeof fotoBase64 === 'string') {
      try {
        const base64 = fotoBase64.includes(',') ? fotoBase64.split(',').pop() : fotoBase64;
        const buffer = Buffer.from(base64, 'base64');
        const filename = `${id}.jpg`;
        await fs.writeFile(path.join(fotosDir, filename), buffer);
        foto = filename;
      } catch (e) {
        console.error('Erro ao salvar foto do produto:', e);
      }
    }
    const variacoesNormalizadas = Array.isArray(variacoes)
      ? variacoes.map((v, idx) => ({
          nome: (v?.nome || '').trim(),
          quantidade: Number(v?.quantidade ?? 0),
          valor: Number(v?.valor ?? 0),
          ordem: idx + 1,
        }))
      : [];
    const novo = {
      id,
      nome,
      categoria,
      quantidade: Number(quantidade),
      valor: valor !== undefined ? Number(valor) : undefined,
      variacoes: variacoesNormalizadas,
      foto,
    };
    produtos.push(novo);
    await fs.writeFile(produtosFilePath, JSON.stringify(produtos, null, 2), 'utf8');
    let fotoUrl = null;
    if (foto) {
      const baseUrl = `${req.protocol}://${req.get('host')}/produtos_fotos/${foto}`;
      let v = '';
      try {
        const stat = fsSync.statSync(path.join(fotosDir, foto));
        v = `?v=${stat.mtimeMs}`;
      } catch {}
      fotoUrl = `${baseUrl}${v}`;
    }
    res.status(200).json({ mensagem: 'Produto criado', produto: { ...novo, fotoUrl } });
  } catch (err) {
    console.error('Erro em /produtos (POST):', err);
    res.status(500).json({ mensagem: 'Erro ao criar produto' });
  }
});

app.get('/produtos', async (req, res) => {
  try {
    let produtos = [];
    try {
      const raw = await fs.readFile(produtosFilePath, 'utf8');
      produtos = raw ? JSON.parse(raw) : [];
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    const withUrls = produtos.map(p => {
      const baseUrl = p.foto ? `${req.protocol}://${req.get('host')}/produtos_fotos/${p.foto}` : null;
      if (!baseUrl) return { ...p, fotoUrl: null };
      let v = '';
      try {
        const stat = fsSync.statSync(path.join(fotosDir, p.foto));
        v = `?v=${stat.mtimeMs}`;
      } catch {}
      return { ...p, fotoUrl: `${baseUrl}${v}` };
    });
    res.json(withUrls);
  } catch (err) {
    console.error('Erro em /produtos (GET):', err);
    res.status(500).json({ mensagem: 'Erro ao carregar produtos' });
  }
});

// DELETE produto por id
app.delete('/produtos/:id', async (req, res) => {
  try {
    const id = req.params.id;
    let produtos = [];
    try {
      const raw = await fs.readFile(produtosFilePath, 'utf8');
      produtos = raw ? JSON.parse(raw) : [];
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    const index = produtos.findIndex(p => String(p.id) === String(id));
    if (index === -1) return res.status(404).json({ mensagem: 'Produto não encontrado' });

    const removido = produtos.splice(index, 1)[0];

    // Remove arquivo de foto se existir
    if (removido && removido.foto) {
      try {
        const fotoPath = path.join(fotosDir, removido.foto);
        await fs.unlink(fotoPath);
      } catch (e) {
        // se não existir, ignora
        if (e.code !== 'ENOENT') console.warn('Falha ao remover foto do produto:', e);
      }
    }

    await fs.writeFile(produtosFilePath, JSON.stringify(produtos, null, 2), 'utf8');
    return res.status(200).json({ mensagem: 'Produto excluído com sucesso', produto: removido });
  } catch (err) {
    console.error('Erro em /produtos/:id (DELETE):', err);
    res.status(500).json({ mensagem: 'Erro ao excluir produto' });
  }
});
app.put('/produtos/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { nome, categoria, quantidade, fotoBase64, valor, variacoes } = req.body || {};
    let produtos = [];
    try {
      const raw = await fs.readFile(produtosFilePath, 'utf8');
      produtos = raw ? JSON.parse(raw) : [];
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    const index = produtos.findIndex(p => String(p.id) === String(id));
    if (index === -1) return res.status(404).json({ mensagem: 'Produto não encontrado' });

    const atual = produtos[index];
    let foto = atual.foto || null;

    if (fotoBase64 && typeof fotoBase64 === 'string') {
      try {
        const base64 = fotoBase64.includes(',') ? fotoBase64.split(',').pop() : fotoBase64;
        const buffer = Buffer.from(base64, 'base64');
        const filename = `${id}.jpg`;
        await fs.writeFile(path.join(fotosDir, filename), buffer);
        foto = filename;
      } catch (e) {
        console.error('Erro ao salvar foto do produto (PUT):', e);
      }
    }

    // Normaliza variações, se enviadas
    const variacoesNormalizadas = Array.isArray(variacoes)
      ? variacoes.map((v, idx) => ({
          nome: (v?.nome || '').trim(),
          quantidade: Number(v?.quantidade ?? 0),
          valor: Number(v?.valor ?? 0),
          ordem: idx + 1,
        }))
      : undefined;

    // Se quantidade não foi enviada, e variações foram enviadas, soma das variações
    const quantidadeFinal = quantidade !== undefined
      ? Number(quantidade)
      : (Array.isArray(variacoesNormalizadas)
          ? variacoesNormalizadas.reduce((sum, v) => sum + Number(v.quantidade || 0), 0)
          : atual.quantidade);

    const atualizado = {
      ...atual,
      nome: nome !== undefined ? nome : atual.nome,
      categoria: categoria !== undefined ? categoria : atual.categoria,
      quantidade: quantidadeFinal,
      valor: valor !== undefined ? Number(valor) : atual.valor,
      variacoes: variacoesNormalizadas !== undefined ? variacoesNormalizadas : (atual.variacoes || []),
      foto,
    };

    produtos[index] = atualizado;
    await fs.writeFile(produtosFilePath, JSON.stringify(produtos, null, 2), 'utf8');

    let fotoUrl = null;
    if (atualizado.foto) {
      const baseUrl = `${req.protocol}://${req.get('host')}/produtos_fotos/${atualizado.foto}`;
      let v = '';
      try {
        const stat = fsSync.statSync(path.join(fotosDir, atualizado.foto));
        v = `?v=${stat.mtimeMs}`;
      } catch {}
      fotoUrl = `${baseUrl}${v}`;
    }
    res.json({ mensagem: 'Produto atualizado', produto: { ...atualizado, fotoUrl } });
  } catch (err) {
    console.error('Erro em /produtos/:id (PUT):', err);
    res.status(500).json({ mensagem: 'Erro ao atualizar produto' });
  }
});

 app.put('/atualizar-cliente', async (req, res) => {
  const { id, nome, obs, telefone, bairro, endereço, indicadorId } = req.body;
  const filePath = path.join(__dirname, 'clientes.json');

  try {
    const data = await fs.readFile(filePath, 'utf8');
    const clientes = data ? JSON.parse(data) : [];

    const index = clientes.findIndex(cliente => cliente.id === id);

    if (index === -1) {
      return res.status(404).json({ mensagem: 'Cliente não encontrado' });
    }

    // Mantém o mesmo ID ao atualizar os dados do cliente
    clientes[index] = {
      id,
      nome,
      obs,
      telefone,
      bairro,
      endereço,
      indicadorId
    };

    await fs.writeFile(filePath, JSON.stringify(clientes, null, 2));

    res.status(200).json({ mensagem: 'Cliente atualizado com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar cliente:', error);
    res.status(500).json({ mensagem: 'Erro ao atualizar cliente' });
  }
});

  app.delete('/excluir-cliente', async (req, res) => {
  const id = req.query.idCliente; // pegar o id pela query string

  if (!id) {
    return res.status(400).json({ mensagem: 'ID do cliente não fornecido' });
  }

  const filePath = path.join(__dirname, 'clientes.json');

  try {
    const data = await fs.readFile(filePath, 'utf8');
    let clientes = data ? JSON.parse(data) : [];

    const index = clientes.findIndex(cliente => cliente.id === id);

    if (index === -1) {
      return res.status(404).json({ mensagem: 'Cliente não encontrado' });
    }

    clientes.splice(index, 1); // Remove o cliente da lista

    await fs.writeFile(filePath, JSON.stringify(clientes, null, 2)); // Atualiza o arquivo

    res.status(200).json({ mensagem: 'Cliente excluído com sucesso' });
  } catch (error) {
    console.error('Erro ao excluir cliente:', error);
    res.status(500).json({ mensagem: 'Erro ao excluir cliente' });
  }
});

  app.post('/registrar-venda', async (req, res) => {
    const {
      titulo,
      idCliente,
      nomeCliente,
      obsCliente,
      categoria,
      produto,
      desconto,
      valor,
      valorEntrada,
      number,
      talao,
      parcelas,
      vencimento,
      proxvencimento,
      valorParcela,
      pagoAvista,
      data,
    } = req.body;
  
    const vendasFilePath = path.join(__dirname, 'vendas.json');
  
    if (!nomeCliente || !categoria) {
      return res.status(400).json({ mensagem: 'Nome do cliente e categoria são obrigatórios.' });
    }
  
    try {
      let vendas = [];
      try {
        const dataFile = await fs.readFile(vendasFilePath, 'utf8');
        if (dataFile) {
          vendas = JSON.parse(dataFile).vendas || [];
        }
      } catch (error) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
      }
  
      // Geração das parcelas detalhadas
      const parcelasDetalhes = Array.from({ length: parseInt(parcelas) }, (_, i) => {
  const [ano, mes, dia] = vencimento.split('-').map(Number); // assume "YYYY-MM-DD"
  const dataBase = new Date(ano, mes - 1 + i, 1); // dia 1 de cada mês, somando os meses

  // Define o último dia do mês
  const ultimoDia = new Date(dataBase.getFullYear(), dataBase.getMonth() + 1, 0).getDate();
  const diaFinal = Math.min(dia, ultimoDia); // se dia original for 30/31, ajusta p/ fim do mês

  const vencimentoParcela = new Date(dataBase.getFullYear(), dataBase.getMonth(), diaFinal);

  return {
    numero: i + 1,
    paga: false,
    valorParcela,
    vencimento: vencimentoParcela.toISOString().split('T')[0],
  };
});
  
      const novaVenda = {
        titulo,
        idCliente,
        nomeCliente,
        obsCliente,
        categoria,
        produto,
        valor,
        desconto,
        valorEntrada,
        number,
        talao,
        parcelas,
        vencimento,
        proxvencimento,
        valorParcela,
        pagoAvista,
        data: data || new Date().toISOString(),
        parcelasDetalhes
      };
  
      vendas.push(novaVenda);
  
      await fs.writeFile(vendasFilePath, JSON.stringify({ vendas }, null, 2));
      res.status(200).json({ mensagem: 'Venda registrada com sucesso!' });
    } catch (error) {
      console.error('Erro ao registrar venda:', error);
      res.status(500).json({ mensagem: 'Erro ao registrar venda' });
    }
  });

  app.get('/vendas', async (req, res) => {
  const vendasFilePath = path.join(__dirname, 'vendas.json');
  const finalizadosFilePath = path.join(__dirname, 'finalizados.json');

  try {
    // Lê vendas.json
    const dataVendas = await fs.readFile(vendasFilePath, 'utf8');
    const vendasJson = dataVendas ? JSON.parse(dataVendas) : { vendas: [] };

    // Lê finalizados.json
    let finalizadosJson = { vendas: [] };
    try {
      const dataFinalizados = await fs.readFile(finalizadosFilePath, 'utf8');
      finalizadosJson = dataFinalizados ? JSON.parse(dataFinalizados) : { vendas: [] };
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    // Se tiver idCliente na query, filtra ambos os arrays
    const idCliente = req.query.idCliente;
    const vendasFiltradas = idCliente
      ? vendasJson.vendas.filter((v) => v.idCliente === idCliente)
      : vendasJson.vendas;

    const finalizadosFiltrados = idCliente
      ? finalizadosJson.vendas.filter((v) => v.idCliente === idCliente)
      : finalizadosJson.vendas;

    res.status(200).json({
      vendas: { vendas: vendasFiltradas },
      finalizados: { vendas: finalizadosFiltrados }
    });
  } catch (error) {
    console.error('Erro ao ler vendas e finalizados:', error);
    res.status(500).json({ mensagem: 'Erro ao ler vendas e finalizados' });
  }
});
  

app.get('/score-cliente', async (req, res) => {
  try {
    const idCliente = req.query.idCliente;
    if (!idCliente) {
      return res.status(400).json({ mensagem: 'idCliente é obrigatório' });
    }

    const vendasFilePath = path.join(__dirname, 'vendas.json');
    const finalizadosFilePath = path.join(__dirname, 'finalizados.json');

    const dataVendas = await fs.readFile(vendasFilePath, 'utf8');
    const vendasJson = dataVendas ? JSON.parse(dataVendas) : { vendas: [] };

    let finalizadosJson = { vendas: [] };
    try {
      const dataFinalizados = await fs.readFile(finalizadosFilePath, 'utf8');
      finalizadosJson = dataFinalizados ? JSON.parse(dataFinalizados) : { vendas: [] };
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    const todasVendasDoCliente = [...(vendasJson.vendas || []), ...(finalizadosJson.vendas || [])]
      .filter((v) => v.idCliente === idCliente);

    const categorias = { excelente: 0, otimo: 0, bom: 0, ruim: 0, pessimo: 0 };
    const detalhes = [];
    let totalParcelasConsideradas = 0;

    for (const venda of todasVendasDoCliente) {
      const parcelas = Array.isArray(venda.parcelasDetalhes) ? venda.parcelasDetalhes : [];
      for (const p of parcelas) {
        if (!p || !p.paga || !p.dataPagamento || p.dataPagamento === 'pendente') continue;
        const venc = dayjs(p.vencimento);
        const pag = dayjs(p.dataPagamento);
        if (!venc.isValid() || !pag.isValid()) continue;

        const atrasoDias = pag.diff(venc, 'day');
        let categoria = '';
        if (atrasoDias < 0) {
          categoria = 'excelente';
        } else if (atrasoDias <= 2) {
          categoria = 'otimo';
        } else if (atrasoDias >= 5 && atrasoDias <= 10) {
          categoria = 'bom';
        } else if (atrasoDias > 10 && atrasoDias <= 30) {
          categoria = 'ruim';
        } else if (atrasoDias > 30) {
          categoria = 'pessimo';
        } else {
          categoria = 'bom'; // Assumimos 3-4 dias como 'bom' para não perder casos
        }

        categorias[categoria] += 1;
        totalParcelasConsideradas += 1;
        detalhes.push({
          talao: venda.talao,
          numeroParcela: p.numero,
          vencimento: p.vencimento,
          dataPagamento: p.dataPagamento,
          atrasoDias,
          categoria,
        });
      }
    }

    return res.status(200).json({
      idCliente,
      totalParcelasConsideradas,
      categorias,
      detalhes,
    });
  } catch (error) {
    console.error('Erro ao calcular score do cliente:', error);
    return res.status(500).json({ mensagem: 'Erro ao calcular score do cliente' });
  }
});
  

 app.put('/vendas', async (req, res) => {
  const { talao, ...novosDados } = req.body;
  const vendasFilePath = path.join(__dirname, 'vendas.json');
  const finalizadosFilePath = path.join(__dirname, 'finalizados.json');

  try {
    // Lê arquivos
    const dataVendas = await fs.readFile(vendasFilePath, 'utf8').catch(() => '{"vendas": []}');
    const vendasJson = JSON.parse(dataVendas);

    const dataFinalizados = await fs.readFile(finalizadosFilePath, 'utf8').catch(() => '{"vendas": []}');
    const finalizadosJson = JSON.parse(dataFinalizados);

    // Procura venda em vendas.json
    let index = vendasJson.vendas.findIndex(v => v.talao === talao);
    let origem = "vendas";

    // Se não achou, procura em finalizados.json
    if (index === -1) {
      index = finalizadosJson.vendas.findIndex(v => v.talao === talao);
      origem = "finalizados";
    }

    if (index === -1) {
      return res.status(404).json({ mensagem: "Venda não encontrada" });
    }

    // Atualiza a venda
    let venda;
    if (origem === "vendas") {
      venda = { ...vendasJson.vendas[index], ...novosDados };
      vendasJson.vendas[index] = venda;
    } else {
      venda = { ...finalizadosJson.vendas[index], ...novosDados };
      finalizadosJson.vendas[index] = venda;
    }

    // Regras de movimentação:
    if (venda.finalizada === true && origem === "vendas") {
      // Mover de vendas -> finalizados
      finalizadosJson.vendas.push(venda);
      vendasJson.vendas.splice(index, 1);
    } else if (venda.finalizada === false && origem === "finalizados") {
      // Mover de finalizados -> vendas
      vendasJson.vendas.push(venda);
      finalizadosJson.vendas.splice(index, 1);
    }

    // Salva os arquivos
    await fs.writeFile(vendasFilePath, JSON.stringify(vendasJson, null, 2), 'utf8');
    await fs.writeFile(finalizadosFilePath, JSON.stringify(finalizadosJson, null, 2), 'utf8');

    res.status(200).json({ vendas: vendasJson, finalizados: finalizadosJson });

  } catch (error) {
    console.error("Erro ao atualizar venda:", error);
    res.status(500).json({ mensagem: "Erro ao atualizar venda" });
  }
});



  app.delete('/vendas/:talao', async (req, res) => {
    const { talao } = req.params;
    const vendasFilePath = path.join(__dirname, 'vendas.json');
  
    try {
      const data = await fs.readFile(vendasFilePath, 'utf8');
      const json = JSON.parse(data);
  
      const vendasFiltradas = json.vendas.filter((v) => v.talao !== talao);
  
      if (vendasFiltradas.length === json.vendas.length) {
        return res.status(404).json({ message: 'Venda não encontrada.' });
      }
  
      json.vendas = vendasFiltradas;
      await fs.writeFile(vendasFilePath, JSON.stringify(json, null, 2));
  
      res.status(200).json({ message: 'Venda excluída com sucesso.' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao excluir venda.' });
    }
  });


  app.put('/vendas/parcelas', async (req, res) => {
    const { talao, numeroParcela } = req.body;
    const vendasFilePath = path.join(__dirname, 'vendas.json');
  
    try {
      const data = await fs.readFile(vendasFilePath, 'utf8');
      const json = JSON.parse(data);
  
      const venda = json.vendas.find((venda) => venda.talao === talao);
  
      if (venda) {
        const parcela = venda.parcelasDetalhes.find(p => p.numero === numeroParcela);
  
        if (parcela) {
          parcela.paga = true;
  
          // Atualiza a data de vencimento da próxima parcela
          const proximaParcela = venda.parcelasDetalhes.find(p => p.numero === numeroParcela + 1);
          if (proximaParcela) {
            const novaData = new Date(proximaParcela.vencimento);
            novaData.setMonth(novaData.getMonth() + 1);
            proximaParcela.vencimento = novaData.toISOString().split('T')[0];
          }
  
          await fs.writeFile(vendasFilePath, JSON.stringify(json, null, 2), 'utf8');
          return res.status(200).json({ mensagem: 'Parcela atualizada com sucesso!' });
        } else {
          return res.status(404).json({ mensagem: 'Parcela não encontrada' });
        }
      }
  
      res.status(404).json({ mensagem: 'Venda não encontrada' });
    } catch (error) {
      console.error('Erro ao atualizar parcela:', error);
      res.status(500).json({ mensagem: 'Erro ao atualizar parcela' });
    }
  });

  const finalizadoFilePath = path.join(__dirname, 'finalizados.json');

  async function moverVendasFinalizadas() {
  try {
    // Lê vendas.json
    const data = await fs.readFile(vendasFilePath, 'utf8');
    const vendasJson = JSON.parse(data);

    // Se não existir finalizado.json, cria
    let finalizadoJson = { vendas: [] };
    try {
      const dataFinalizado = await fs.readFile(finalizadoFilePath, 'utf8');
      if (dataFinalizado) {
        finalizadoJson = JSON.parse(dataFinalizado);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }

    const finalizadas = vendasJson.vendas.filter(v => v.finalizada === true);
    const naoFinalizadas = vendasJson.vendas.filter(v => v.finalizada !== true);

    if (finalizadas.length > 0) {
      console.log(`Movendo ${finalizadas.length} vendas finalizadas...`);

      // Adiciona no finalizado.json
      finalizadoJson.vendas.push(...finalizadas);

      // Salva os arquivos atualizados
      await fs.writeFile(finalizadoFilePath, JSON.stringify(finalizadoJson, null, 2), 'utf8');
      await fs.writeFile(vendasFilePath, JSON.stringify({ vendas: naoFinalizadas }, null, 2), 'utf8');

      console.log("Finalizadas movidas com sucesso!");
    }
  } catch (error) {
    console.error("Erro ao mover vendas finalizadas:", error);
  }
}

async function retornarVendasNaoFinalizadas() {
  try {
    // Lê vendas.json
    const dataVendas = await fs.readFile(vendasFilePath, 'utf8');
    const vendasJson = dataVendas ? JSON.parse(dataVendas) : { vendas: [] };

    // Lê finalizados.json
    let finalizadosJson = { vendas: [] };
    try {
      const dataFinalizados = await fs.readFile(finalizadoFilePath, 'utf8');
      if (dataFinalizados) {
        finalizadosJson = JSON.parse(dataFinalizados);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    // Filtra vendas que não estão mais finalizadas
    const naoFinalizadas = finalizadosJson.vendas.filter(v => v.finalizada === false);
    const aindaFinalizadas = finalizadosJson.vendas.filter(v => v.finalizada !== false);

    if (naoFinalizadas.length > 0) {
      console.log(`Movendo ${naoFinalizadas.length} vendas de volta para vendas.json...`);

      // Adiciona de volta ao vendas.json
      vendasJson.vendas.push(...naoFinalizadas);

      // Atualiza os arquivos
      await fs.writeFile(vendasFilePath, JSON.stringify(vendasJson, null, 2), 'utf8');
      await fs.writeFile(finalizadoFilePath, JSON.stringify({ vendas: aindaFinalizadas }, null, 2), 'utf8');

      console.log("Vendas retornadas com sucesso!");
    }
  } catch (error) {
    console.error("Erro ao retornar vendas não finalizadas:", error);
  }
}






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

  // Estrutura para armazenar os totais por categoria
  const totaisPorCategoria = {
    "Roupas": { total: 0, recebido: 0, faltaReceber: 0, faltaPagar: 0 },
    "Cama, mesa e banho": { total: 0, recebido: 0, faltaReceber: 0, faltaPagar: 0 },
    "Eletrônicos": { total: 0, recebido: 0, faltaReceber: 0, faltaPagar: 0 }
  };

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo');
      if (vencimento.month() + 1 === mesAtual && vencimento.year() === anoAtual) {
        const valor = calcularValor(parcela.valorParcela);
        const categoria = venda.categoria;

        if (totaisPorCategoria[categoria]) {
          totaisPorCategoria[categoria].total += valor;
          if (parcela.paga) {
            totaisPorCategoria[categoria].recebido += valor;
          } else {
            totaisPorCategoria[categoria].faltaReceber += valor;
          }
        }
      }

      // Cálculo de "falta pagar" - valor total das parcelas não pagas
      if (!parcela.paga) {
        const categoria = venda.categoria;
        const valor = calcularValor(parcela.valorParcela);

        if (totaisPorCategoria[categoria]) {
          totaisPorCategoria[categoria].faltaPagar += valor;
        }
      }
    });
  });

  // Calculando totais para o mês
  let totalMes = 0;
  let jaRecebidoMes = 0;
  let faltaReceberMes = 0;
  let faltaPagarMes = 0;

  Object.keys(totaisPorCategoria).forEach(categoria => {
    totalMes += totaisPorCategoria[categoria].total;
    jaRecebidoMes += totaisPorCategoria[categoria].recebido;
    faltaReceberMes += totaisPorCategoria[categoria].faltaReceber;
    faltaPagarMes += totaisPorCategoria[categoria].faltaPagar;
  });

  const jaRecebido = totalMes - faltaReceberMes;

  return {
    totalMesAtual: totalMes.toFixed(2),
    faltaReceberMes: faltaReceberMes.toFixed(2),
    jaRecebidoMes: jaRecebido.toFixed(2),
    faltaPagarMes: faltaPagarMes.toFixed(2),
    totaisPorCategoria // Envia o total por categoria
  };
}

// 🔹 Entradas do dia (baseado em valorEntrada)
// 🔹 Entradas do dia (usa horário da VPS)
function calcularTotalEntradasDia(vendas, categoriaSelecionada) {
  const hojeYMD = dayjs().format('YYYY-MM-DD'); // data da VPS
  if (!hojeYMD) return 0;

  return vendas.reduce((total, venda) => {
    if (
      categoriaSelecionada &&
      categoriaSelecionada !== "Todos" &&
      venda.categoria !== categoriaSelecionada
    ) {
      return total;
    }

    const vendaYMD = dayjs(venda.data).format('YYYY-MM-DD'); // data da venda
    if (!vendaYMD || vendaYMD !== hojeYMD) return total;

    return total + parseValorFlexivel(venda.valorEntrada || 0);
  }, 0);
}

// 🔹 Entradas do mês (usa horário da VPS)
function calcularTotalEntradasMes(vendas, categoriaSelecionada) {
  const hoje = dayjs(); // data da VPS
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

    const dataVenda = dayjs(venda.data);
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

  // Estrutura para armazenar os totais do dia por categoria
  const totaisPorCategoriaDia = {
    "Roupas": 0,
    "Cama, mesa e banho": 0,
    "Eletrônicos": 0
  };

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      const vencimento = dayjs(parcela.vencimento).tz('America/Sao_Paulo');
      if (vencimento.date() === dia && vencimento.month() + 1 === mes && vencimento.year() === ano) {
        const valor = calcularValor(parcela.valorParcela);
        const categoria = venda.categoria;

        // Verifica se a categoria é válida e acumula o total
        if (totaisPorCategoriaDia[categoria] !== undefined) {
          totaisPorCategoriaDia[categoria] += valor;
        }
      }
    });
  });

  // Retorna os totais por categoria para o dia
  return totaisPorCategoriaDia;
}

async function calcularTotalRecebidoDiaAtual() {
  const todasVendas = await carregarTodasVendas();

  const hoje = dayjs().tz('America/Sao_Paulo');
  const dia = hoje.date();
  const mes = hoje.month() + 1;
  const ano = hoje.year();

  // Estrutura para armazenar o total recebido por categoria
  const totaisPorCategoriaRecebido = {
    "Roupas": 0,
    "Cama, mesa e banho": 0,
    "Eletrônicos": 0
  };

  todasVendas.forEach(venda => {
    if (!venda.parcelasDetalhes) return;

    venda.parcelasDetalhes.forEach(parcela => {
      if (!parcela.paga || !parcela.dataPagamento) return;

      const dataPag = dayjs(parcela.dataPagamento).tz('America/Sao_Paulo');
      if (dataPag.date() === dia && dataPag.month() + 1 === mes && dataPag.year() === ano) {
        const categoria = venda.categoria;
        const valor = calcularValor(parcela.valorParcela);

        // Acumula o valor pago na categoria correspondente
        if (totaisPorCategoriaRecebido[categoria] !== undefined) {
          totaisPorCategoriaRecebido[categoria] += valor;
        }
      }
    });
  });

  return totaisPorCategoriaRecebido;
}



app.get('/resumo-financeiro', async (req, res) => {
  try {
    const todasVendas = await carregarTodasVendas();
    const { totalMesAtual, faltaReceberMes, jaRecebidoMes, faltaPagarMes, totaisPorCategoria } = await calcularRecebimentosMes();
    const totaisPorCategoriaDia = await calcularTotalDiaAtual();  // Obtém os totais do dia por categoria
    const totaisRecebidoDiaAtual = await calcularTotalRecebidoDiaAtual(); // Obtém os totais recebidos do dia por categoria
    const entradasDoDia = calcularTotalEntradasDia(todasVendas);
    const entradasDoMes = calcularTotalEntradasMes(todasVendas);

    // Data e hora atual de São Paulo
    const dataHoraAtualSP = dayjs().tz('America/Sao_Paulo').format('YYYY-MM-DD HH:mm:ss');

    // Formata números no padrão brasileiro
    const formatarBR = (valor) => Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Somando todos os totais de cada categoria para o totalRecebidoDiaAtual
    const totalRecebidoDiaAtualGeral = Object.values(totaisRecebidoDiaAtual).reduce((total, valor) => total + parseFloat(valor), 0);

    res.json({
      totalMesAtual: formatarBR(totalMesAtual),
      faltaReceberMes: formatarBR(faltaReceberMes),
      jaRecebidoMes: formatarBR(jaRecebidoMes),
      faltaPagarMes: formatarBR(faltaPagarMes),
      totalDiaAtual: formatarBR(totaisPorCategoriaDia["Roupas"] + totaisPorCategoriaDia["Cama, mesa e banho"] + totaisPorCategoriaDia["Eletrônicos"]),
      totalRecebidoDiaAtual: {
        "Roupas": formatarBR(totaisRecebidoDiaAtual["Roupas"]),
        "Cama, mesa e banho": formatarBR(totaisRecebidoDiaAtual["Cama, mesa e banho"]),
        "Eletrônicos": formatarBR(totaisRecebidoDiaAtual["Eletrônicos"]),
        "Total Geral": formatarBR(totalRecebidoDiaAtualGeral.toFixed(2)) // Total Geral de Recebido no Dia
      },
      entradasDoDia: formatarBR(entradasDoDia),
      entradasDoMes: formatarBR(entradasDoMes),
      totaisPorCategoria: {
        "Roupas": {
          total: formatarBR(totaisPorCategoria["Roupas"].total),
          recebido: formatarBR(totaisPorCategoria["Roupas"].recebido),
          faltaReceber: formatarBR(totaisPorCategoria["Roupas"].faltaReceber),
          faltaPagar: formatarBR(totaisPorCategoria["Roupas"].faltaPagar),
        },
        "Cama, mesa e banho": {
          total: formatarBR(totaisPorCategoria["Cama, mesa e banho"].total),
          recebido: formatarBR(totaisPorCategoria["Cama, mesa e banho"].recebido),
          faltaReceber: formatarBR(totaisPorCategoria["Cama, mesa e banho"].faltaReceber),
          faltaPagar: formatarBR(totaisPorCategoria["Cama, mesa e banho"].faltaPagar),
        },
        "Eletrônicos": {
          total: formatarBR(totaisPorCategoria["Eletrônicos"].total),
          recebido: formatarBR(totaisPorCategoria["Eletrônicos"].recebido),
          faltaReceber: formatarBR(totaisPorCategoria["Eletrônicos"].faltaReceber),
          faltaPagar: formatarBR(totaisPorCategoria["Eletrônicos"].faltaPagar),
        }
      },
      totaisPorCategoriaDia, // Passa os totais do dia para o frontend
      dataHoraAtualSP
    });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao calcular resumo financeiro' });
  }
});



app.get("/vendas/filtrar", async (req, res) => {
  const { dias } = req.query;
  console.log("Query recebida:", req.query);

  const periodoDias = parseInt(dias);
  if (!periodoDias || isNaN(periodoDias)) {
    console.log("Parâmetro 'dias' inválido:", dias);
    return res.status(400).json({ error: "Parâmetro 'dias' inválido" });
  }

  try {
    // Lê os arquivos vendas.json e finalizados.json
    console.log("Lendo arquivos...");
    const [rawVendas, rawFinalizados] = await Promise.all([
      fs.readFile(vendasFilePath, "utf-8").catch(() => '{"vendas":[] }'),
      fs.readFile(finalizadosFilePath, "utf-8").catch(() => '{"vendas":[] }')
    ]);

    const dataVendas = JSON.parse(rawVendas);
    const dataFinalizados = JSON.parse(rawFinalizados);

    const todasVendas = [...(dataVendas.vendas || []), ...(dataFinalizados.vendas || [])];
    console.log(`Total de vendas somando finalizados: ${todasVendas.length}`);

    const agora = new Date();
    const dataLimite = new Date();
    dataLimite.setDate(agora.getDate() - (periodoDias - 1));  // Ajuste para contar o dia atual como 1º dia
    console.log(`Filtrando vendas entre ${dataLimite} e ${agora}`);

    // Filtra as vendas dentro do período
    const filtradas = todasVendas.filter((v) => {
      if (!v.data) {
        console.log("Venda sem data:", v);
        return false;
      }
      const dataVenda = new Date(v.data);
      if (isNaN(dataVenda)) {
        console.log("Data inválida em venda:", v);
        return false;
      }
      return dataVenda >= dataLimite && dataVenda <= agora;
    });

    console.log(`Vendas filtradas: ${filtradas.length}`);

    // Categorias desejadas
    const categorias = ['Cama, mesa e banho', 'Roupas', 'Eletrônicos'];

    // Inicializa a estrutura para armazenar vendas por dia, por categoria e a quantidade de vendas
    const vendasPorDiaECategoria = {};

    // Gera a lista de dias no intervalo, incluindo o dia atual
    const diasArray = [];
    for (let i = 0; i < periodoDias; i++) {
      const dia = new Date(dataLimite);
      dia.setDate(dataLimite.getDate() + i); // Calcula os dias a partir do limite
      const diaFormatado = dia.toISOString().split('T')[0]; // Formato YYYY-MM-DD
      diasArray.push(diaFormatado);
    }

    // Inclui explicitamente o dia atual no array
    const diaAtual = new Date().toISOString().split('T')[0]; // Pega o dia atual no formato YYYY-MM-DD
    if (!diasArray.includes(diaAtual)) {
      diasArray.push(diaAtual);
    }

    // Inicializa os dias no objeto de vendasPorDiaECategoria
    diasArray.forEach(dia => {
      vendasPorDiaECategoria[dia] = categorias.reduce((acc, cat) => {
        acc[cat] = { total: 0, quantidade: 0 }; // Inicializa com zero para cada categoria
        return acc;
      }, {});
    });

    // Calcula vendas por categoria, por dia e a quantidade de vendas
    filtradas.forEach((v) => {
      const categoria = v.categoria;
      const dataVenda = new Date(v.data);
      const dia = dataVenda.toISOString().split('T')[0]; // Pega a data no formato "YYYY-MM-DD"

      if (vendasPorDiaECategoria[dia]) {
        if (vendasPorDiaECategoria[dia][categoria]) {
          vendasPorDiaECategoria[dia][categoria].total += parseFloat(v.valor || 0);
          vendasPorDiaECategoria[dia][categoria].quantidade += 1;
        }
      }
    });

    console.log("Vendas por dia e categoria:", vendasPorDiaECategoria);

    // Calcula o total geral e total por categoria
    const total = filtradas.reduce((acc, v) => acc + parseFloat(v.valor || 0), 0);
    const totalPorCategoria = {};
    categorias.forEach(cat => {
      totalPorCategoria[cat] = filtradas
        .filter(v => v.categoria === cat)
        .reduce((acc, v) => acc + parseFloat(v.valor || 0), 0);
    });

    // Função para formatar os números com ponto para milhar e vírgula para decimal
    const formatarNumero = (numero) => {
      return numero.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    console.log("Total calculado:", total);
    console.log("Total por categoria:", totalPorCategoria);

    res.json({
      periodo: `${periodoDias} dias`,
      totalGeral: formatarNumero(total), // Formatando com ponto e vírgula
      totalPorCategoria: Object.fromEntries(
        Object.entries(totalPorCategoria).map(([cat, valor]) => [cat, formatarNumero(valor)]),
      ),
      quantidade: filtradas.length,
      vendasPorDiaECategoria: vendasPorDiaECategoria,  // Envia as vendas por dia, categoria e quantidade
    });
  } catch (error) {
    console.error("Erro ao processar vendas:", error);
    res.status(500).json({ error: "Erro ao processar vendas" });
  }
});


const filePath = path.join(__dirname, 'despesas.json');

// Função para salvar despesa no arquivo
const salvarDespesa = async (novaDespesa) => {
  try {
    // Ler o arquivo de despesas
    const data = await fs.readFile(filePath, 'utf8');
    let despesas = data ? JSON.parse(data) : [];

    // Gera um id caso não exista
    const comId = { ...novaDespesa };
    if (!comId.id) {
      comId.id = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    }

    // Adiciona a nova despesa
    despesas.push(comId);

    // Atualiza o arquivo com a nova despesa
    await fs.writeFile(filePath, JSON.stringify(despesas, null, 2));

    console.log('Despesa salva com sucesso!');
    return comId;
  } catch (error) {
    console.error('Erro ao salvar a despesa:', error);
    throw new Error('Erro ao salvar a despesa');
  }
};

// Rota para adicionar uma nova despesa
app.post('/despesas', async (req, res) => {
  const { categoria,
      subcategoria,
      titulo,
      valor,
      tipoPagamento,
      dataDespesa } = req.body;

  // Validar os dados
  if (!titulo || !subcategoria || !valor || !tipoPagamento) {
    return res.status(400).json({ mensagem: 'Todos os campos são obrigatórios!' });
  }

  // Validar valor
  const valorNumerico = parseFloat(valor);
  if (isNaN(valorNumerico)) {
    return res.status(400).json({ mensagem: 'O valor deve ser um número válido!' });
  }

  // Criar o objeto da despesa
  const novaDespesa = { categoria, subcategoria, titulo, valor: valorNumerico, tipoPagamento, dataDespesa };

  try {
    const criada = await salvarDespesa(novaDespesa);
    res.status(201).json({ mensagem: 'Despesa salva com sucesso!', despesa: criada });
  } catch (error) {
    res.status(500).json({ mensagem: 'Erro ao salvar a despesa' });
  }
});

// Rota para atualizar uma despesa por ID
app.put('/despesas/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const update = req.body;
    if (!id || !update) {
      return res.status(400).json({ mensagem: 'Informe id e corpo de atualização' });
    }

    const data = await fs.readFile(filePath, 'utf8');
    let despesas = data ? JSON.parse(data) : [];

    const index = despesas.findIndex(d => String(d.id) === String(id));
    if (index === -1) {
      return res.status(404).json({ mensagem: 'Despesa não encontrada' });
    }

    despesas[index] = { ...despesas[index], ...update };
    await fs.writeFile(filePath, JSON.stringify(despesas, null, 2));
    return res.status(200).json({ mensagem: 'Despesa atualizada com sucesso', despesa: despesas[index] });
  } catch (error) {
    console.error('Erro ao atualizar despesa por id:', error);
    return res.status(500).json({ mensagem: 'Erro ao atualizar despesa por id' });
  }
});

app.get('/despesas', async (req, res) => {
  try {
    // Carregar os dados do arquivo despesas.json
    const data = await fs.readFile(filePath, 'utf8');
    const despesas = JSON.parse(data);

    // Inicializar variáveis para somar as despesas por categoria e subcategoria
    let totaisCategorias = {
      Roupas: { valor: 0, subcategorias: { salario: 0, fornecedores: 0, despesasFixas: 0, extra: 0 } },
      Eletrônicos: { valor: 0, subcategorias: { salario: 0, fornecedores: 0, despesasFixas: 0, extra: 0 } },
      'Cama, mesa e banho': { valor: 0, subcategorias: { salario: 0, fornecedores: 0, despesasFixas: 0, extra: 0 } },
    };

    // Processar as despesas e somar por categoria e subcategoria
    despesas.forEach(despesa => {
      const { categoria, subcategoria, valor } = despesa;

      // Adiciona a despesa no total da subcategoria e categoria correspondente
      if (totaisCategorias[categoria]) {
        totaisCategorias[categoria].valor += valor; // Soma total da categoria
        totaisCategorias[categoria].subcategorias[subcategoria] += valor; // Soma para subcategoria específica
      }
    });

    // Agora, calculamos o total geral
    let totalGeral = 0;
    Object.keys(totaisCategorias).forEach(categoria => {
      totalGeral += totaisCategorias[categoria].valor; // Somando todos os totais das categorias
    });

    // Resposta final com totais por categoria e as subcategorias somadas
    res.status(200).json({
      totalGeral,
      totaisCategorias, // Passando o total de cada categoria
      despesas, // Também retornando todas as despesas
    });
  } catch (error) {
    console.error('Erro ao ler o arquivo ou calcular despesas:', error);
    res.status(500).json({ mensagem: 'Erro ao buscar e calcular as despesas' });
  }
});


// Rota para deletar uma despesa por ID
app.delete('/despesas/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) {
      return res.status(400).json({ mensagem: 'Informe o id para exclusão' });
    }

    const data = await fs.readFile(filePath, 'utf8');
    let despesas = data ? JSON.parse(data) : [];
    const index = despesas.findIndex(d => String(d.id) === String(id));
    if (index === -1) {
      return res.status(404).json({ mensagem: 'Despesa não encontrada' });
    }

    const removida = despesas[index];
    despesas.splice(index, 1);
    await fs.writeFile(filePath, JSON.stringify(despesas, null, 2));
    return res.status(200).json({ mensagem: 'Despesa excluída com sucesso', despesa: removida });
  } catch (error) {
    console.error('Erro ao excluir despesa por id:', error);
    return res.status(500).json({ mensagem: 'Erro ao excluir despesa por id' });
  }
});

// app.listen removido: inicialização de servidor movida para bloco condicional HTTPS/HTTP abaixo


// Ao final do arquivo, substituir o app.listen por lógica que cria HTTPS se disponível
const LISTEN_PORT = Number(process.env.PORT || port);
if (httpsOptions) {
  https.createServer(httpsOptions, app).listen(LISTEN_PORT, () => {
    console.log(`Servidor HTTPS rodando na porta ${LISTEN_PORT}`);
  });
} else {
  app.listen(LISTEN_PORT, () => {
    console.log(`Servidor HTTP rodando na porta ${LISTEN_PORT}`);
  });
}
