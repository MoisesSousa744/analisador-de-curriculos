import { IncomingForm } from 'formidable';
import fs from 'fs';
import pdfParse from 'pdf-parse';
import { GoogleGenerativeAI } from '@google/generative-ai';

// 1. REGRA DA VERCEL: Precisamos avisar a Vercel para não tentar ler o corpo 
// da requisição sozinha, pois nós mesmos vamos lidar com o arquivo PDF usando o Formidable.
export const config = {
  api: { bodyParser: false },
};

export default async function handler(req, res) {
  // Só aceitamos o método POST (enviar dados)
  if (req.method !== 'POST') {
    return res.status(405).json({ erro: 'Apenas o método POST é permitido.' });
  }

  // 2. RECEBER O ARQUIVO: O Formidable "desempacota" a requisição
  const form = new IncomingForm();

  form.parse(req, async (err, fields, files) => {
    if (err) {
      return res.status(500).json({ erro: 'Erro ao receber o arquivo.' });
    }

    try {
      // Extraímos a descrição da vaga (texto) e o currículo (arquivo)
      const descricaoVaga = Array.isArray(fields.vaga) ? fields.vaga[0] : fields.vaga;
      const arquivoPdf = Array.isArray(files.curriculo) ? files.curriculo[0] : files.curriculo;

      // 3. LER O PDF: Transformamos o arquivo físico em texto puro
      const pdfBuffer = fs.readFileSync(arquivoPdf.filepath);
      const dadosPdf = await pdfParse(pdfBuffer);
      const textoCurriculo = dadosPdf.text;

      // 4. CHAMAR A IA: Configuramos o Gemini com nossa Chave Secreta
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      // Vamos usar o modelo 1.5-flash que é super rápido e ótimo para textos
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

      // O Prompt: A instrução exata do que a IA deve fazer
      const prompt = `
        Você é um recrutador técnico especialista. Sua tarefa é analisar o currículo de um candidato com base na descrição de uma vaga e classificá-lo.
        Analise a semântica e o contexto, não apenas palavras exatas.
        
        Retorne o resultado ESTRITAMENTE em formato JSON, sem nenhuma formatação markdown (sem \`\`\`json).

        Formato esperado:
        {
          "classificacao": "Bom para a vaga" | "Mediano para a vaga" | "Tem que melhorar",
          "pontos_fortes": ["...", "..."],
          "pontos_fracos": ["...", "..."]
        }

        Descrição da Vaga:
        ${descricaoVaga}

        Texto do Currículo:
        ${textoCurriculo}
      `;

      // Executamos a chamada
      const resultado = await model.generateContent(prompt);
      let respostaIA = resultado.response.text();

      // Limpamos possíveis sujeiras na resposta da IA para garantir que seja um JSON válido
      respostaIA = respostaIA.replace(/```json/g, '').replace(/```/g, '').trim();

      // 5. DEVOLVER O RESULTADO: Enviamos o JSON limpo para o Frontend
      res.status(200).json(JSON.parse(respostaIA));

    } catch (error) {
      console.error("Erro interno:", error);
      res.status(500).json({ erro: 'Erro ao analisar o currículo.' });
    }
  });
}