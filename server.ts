import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

interface IncomingImageInput {
  mimeType: string;
  base64: string;
  fileName?: string;
}

interface AnalyzeRequestBody {
  images?: IncomingImageInput[];
  technicalSheet?: string;
  existingCategories?: { id: string; name: string }[];
  existingBrands?: { id: string; name: string }[];
}

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BOOTSTRAP_ADMIN_EMAIL = 'gabrielsommer00@gmail.com';
const PORT = Number(process.env.PORT) || 3000;

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

const firebaseConfig = loadFirebaseConfig();

async function verifyStaffRequest(
  req: Request,
): Promise<{ uid: string; email: string; role: 'administrador' | 'funcionario' }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw Object.assign(new Error('Token de autenticação ausente.'), { statusCode: 401 });
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    throw Object.assign(new Error('Token de autenticação inválido.'), { statusCode: 401 });
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  );

  if (!lookupRes.ok) {
    throw Object.assign(new Error('Sessão expirada ou inválida. Faça login novamente.'), {
      statusCode: 401,
    });
  }

  const lookupJson = (await lookupRes.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
  };
  const user = lookupJson.users?.[0];
  if (!user?.localId || !user.email) {
    throw Object.assign(new Error('Usuário não encontrado na sessão.'), { statusCode: 401 });
  }

  if (!user.emailVerified) {
    throw Object.assign(new Error('E-mail da conta precisa estar verificado.'), { statusCode: 403 });
  }

  const emailLower = user.email.toLowerCase();
  if (emailLower === BOOTSTRAP_ADMIN_EMAIL) {
    return { uid: user.localId, email: user.email, role: 'administrador' };
  }

  const roleUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId,
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId,
  )}/documents/roles/${encodeURIComponent(user.localId)}`;

  const roleRes = await fetch(roleUrl, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!roleRes.ok) {
    throw Object.assign(new Error('Acesso restrito à equipe administrativa JM Drums.'), {
      statusCode: 403,
    });
  }

  const roleDoc = (await roleRes.json()) as {
    fields?: { role?: { stringValue?: string } };
  };
  const roleValue = roleDoc.fields?.role?.stringValue;
  if (roleValue !== 'administrador' && roleValue !== 'funcionario') {
    throw Object.assign(new Error('Permissão insuficiente para utilizar o Cadastro Inteligente.'), {
      statusCode: 403,
    });
  }

  return { uid: user.localId, email: user.email, role: roleValue };
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Serviço de análise indisponível: GEMINI_API_KEY não configurada no ambiente do servidor.',
      ),
      { statusCode: 503 },
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    brandName: { type: Type.STRING },
    model: { type: Type.STRING },
    manufacturingPeriod: { type: Type.STRING },
    yearKnown: { type: Type.BOOLEAN },
    year: { type: Type.INTEGER },
    categoryName: { type: Type.STRING },
    subcategory: { type: Type.STRING },
    condition: { type: Type.STRING },
    partZone: { type: Type.STRING },
    shellMaterial: { type: Type.STRING },
    componentMeasurements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          component: { type: Type.STRING },
          diameter: { type: Type.STRING },
          depth: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ['component', 'diameter', 'depth', 'notes'],
      },
    },
    hardwareAndAccessories: { type: Type.STRING },
    finishAndColor: { type: Type.STRING },
    originality: { type: Type.STRING },
    usageMarks: { type: Type.STRING },
    isRareOrVintage: { type: Type.BOOLEAN },
    commercialDescription: { type: Type.STRING },
    specsSummary: { type: Type.STRING },
    suggestedStockQty: { type: Type.INTEGER },
    imageAnalyses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          index: { type: Type.INTEGER },
          componentTag: { type: Type.STRING },
          visualNotes: { type: Type.STRING },
          recommendedPrimary: { type: Type.BOOLEAN },
        },
        required: ['index', 'componentTag', 'visualNotes', 'recommendedPrimary'],
      },
    },
    missingFields: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          field: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['field', 'reason'],
      },
    },
    divergences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          field: { type: Type.STRING },
          sheetValue: { type: Type.STRING },
          visualObservation: { type: Type.STRING },
          severity: { type: Type.STRING },
          note: { type: Type.STRING },
        },
        required: ['field', 'sheetValue', 'visualObservation', 'severity', 'note'],
      },
    },
    fieldProvenance: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          fieldKey: { type: Type.STRING },
          source: { type: Type.STRING },
          note: { type: Type.STRING },
        },
        required: ['fieldKey', 'source', 'note'],
      },
    },
  },
  required: [
    'name',
    'brandName',
    'model',
    'manufacturingPeriod',
    'yearKnown',
    'year',
    'categoryName',
    'subcategory',
    'condition',
    'partZone',
    'shellMaterial',
    'componentMeasurements',
    'hardwareAndAccessories',
    'finishAndColor',
    'originality',
    'usageMarks',
    'isRareOrVintage',
    'commercialDescription',
    'specsSummary',
    'suggestedStockQty',
    'imageAnalyses',
    'missingFields',
    'divergences',
    'fieldProvenance',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/smart-catalog/analyze', async (req: Request, res: Response) => {
    try {
      await verifyStaffRequest(req);

      const body = (req.body ?? {}) as AnalyzeRequestBody;
      const images = Array.isArray(body.images) ? body.images : [];
      const technicalSheet =
        typeof body.technicalSheet === 'string' ? body.technicalSheet.trim() : '';

      if (images.length === 0 && !technicalSheet) {
        res.status(400).json({
          error: 'Envie pelo menos uma fotografia do instrumento ou preencha a ficha técnica.',
        });
        return;
      }

      if (images.length > 10) {
        res.status(400).json({
          error: 'Limite máximo de 10 fotografias por análise.',
        });
        return;
      }

      if (technicalSheet.length > 12000) {
        res.status(400).json({
          error: 'A ficha técnica excede o limite de 12.000 caracteres.',
        });
        return;
      }

      let totalBase64Chars = 0;
      const imageParts: Array<{ inlineData: { mimeType: string; data: string } }> = [];

      for (let idx = 0; idx < images.length; idx++) {
        const img = images[idx];
        if (!img || typeof img.mimeType !== 'string' || typeof img.base64 !== 'string') {
          res.status(400).json({ error: `Fotografia #${idx + 1} possui formato inválido.` });
          return;
        }
        if (!ALLOWED_IMAGE_MIME.has(img.mimeType)) {
          res.status(400).json({
            error: `Formato não suportado na foto #${idx + 1} (${img.mimeType}). Use JPG, PNG ou WEBP.`,
          });
          return;
        }
        const cleanedBase64 = img.base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        if (!cleanedBase64 || cleanedBase64.length > 7_000_000) {
          res.status(400).json({
            error: `Fotografia #${idx + 1} excede o tamanho suportado para análise.`,
          });
          return;
        }
        totalBase64Chars += cleanedBase64.length;
        imageParts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: cleanedBase64,
          },
        });
      }

      if (totalBase64Chars > 22_000_000) {
        res.status(400).json({
          error: 'O conjunto de imagens excede o limite total para análise simultânea.',
        });
        return;
      }

      const categoriesList = (body.existingCategories ?? [])
        .map((c) => c?.name)
        .filter((n): n is string => Boolean(n))
        .slice(0, 30);

      const brandsList = (body.existingBrands ?? [])
        .map((b) => b?.name)
        .filter((n): n is string => Boolean(n))
        .slice(0, 40);

      const ai = createGeminiClient();

      const systemInstruction = `Você é o especialista técnico sênior em catalogação de instrumentos de bateria e percussão da loja e oficina JM Drums ABC (São Caetano do Sul, SP).
Sua função é analisar fotografias reais de um instrumento e cruzar rigorosamente com a ficha técnica fornecida pelo administrador.

REGRAS ABSOLUTAS (INVIOLÁVEIS):
1. NUNCA invente especificações técnicas, medidas, madeiras, ligas metálicas, anos de fabricação ou códigos de modelo que não estejam escritos na ficha técnica ou claramente visíveis/impressos nas fotografias (como badges, selos, gravações a laser ou etiquetas).
2. Se uma informação não puder ser confirmada, preencha com "Não informado" (ou array vazio para medidas desconhecidas) e registre o item em "missingFields" explicando o motivo.
3. NUNCA afirme que uma peça, canoa, aro, esteira, pele ou acabamento é "original de fábrica" apenas pela aparência nas fotos. Em "originality", declare explicitamente quando a originalidade depende de inspeção física ou foi apenas declarada na ficha técnica.
4. Diferencie sempre a origem de cada campo em "fieldProvenance" usando EXCLUSIVAMENTE os códigos:
   - "ficha_tecnica" (dado fornecido na ficha técnica do administrador)
   - "inferido_foto" (característica visual observada nas fotografias)
   - "cruzado" (confirmado tanto pela ficha quanto pelas fotos)
   - "nao_informado" (ausente em ambos)
   Campos esperados em fieldProvenance: name, brandName, model, manufacturingPeriod, categoryName, subcategory, shellMaterial, componentMeasurements, hardwareAndAccessories, finishAndColor, originality, condition, usageMarks, commercialDescription.
5. Em "divergences", compare a ficha técnica com as fotos. Se houver qualquer conflito ou dúvida (ex: ficha diz "Novo" mas fotos mostram marcas de baqueta/oxidação; ficha cita cor/acabamento diferente; ficha lista 5 peças mas foto mostra 4; ficha informa marca/modelo diferente do badge visível), descreva com clareza e severity "alta", "media" ou "baixa". Se não houver divergências, retorne array vazio [].
6. Para "condition", use exatamente um dos valores: "Novo", "Seminovo" ou "Vintage".
7. Para "partZone", use exatamente um dos valores: "bumbo", "caixa", "tons", "surdos", "aros", "peles", "canecas", "esteiras", "pes", "ferragens", "pedais", "pratos", "geral".
8. Para "categoryName", priorize uma das categorias existentes do catálogo: ${
        categoriesList.length > 0
          ? categoriesList.join(', ')
          : 'Baterias completas, Baterias novas, Baterias usadas, Baterias vintage, Caixas, Pratos, Peles, Ferragens, Pedais, Estantes, Acessórios, Peças de reposição'
      }.
9. Marcas já cadastradas no catálogo: ${
        brandsList.length > 0 ? brandsList.join(', ') : 'Tama, Mapex, Pearl, Pinguim, Orion'
      }. Se identificar outra marca legítima claramente (ex: Ludwig, Gretsch, DW, Zildjian, Sabian, Odery, Yamaha, Sonor), informe o nome correto da marca; caso contrário, use "Não informado".
10. Para "imageAnalyses", produza exatamente um item para cada fotografia recebida (index de 0 até ${Math.max(0, images.length - 1)}), identificando qual componente aparece ("Vista geral do kit", "Bumbo", "Caixa", "Tons / Surdos", "Badge / Número de série", "Ferragens / Canoas / Aros", "Prato / Estampa", "Pele / Casco interno", "Detalhe de desgaste / Marca de uso", "Acessório / Pedal") e notas visuais objetivas. Marque apenas UMA foto com recommendedPrimary = true.
11. "commercialDescription" deve ser redigida em português profissional da JM Drums ABC, clara para clientes, mencionando apenas fatos da ficha e observações visuais honestas (sem exageros ou especificações inventadas).`;

      const promptText = `Analise as ${images.length} fotografia(s) anexada(s) em ordem (índice 0 a ${Math.max(0, images.length - 1)}) e cruze com a ficha técnica abaixo.

FICHA TÉCNICA DO ADMINISTRADOR:
${technicalSheet || '(Nenhuma ficha técnica informada — basear-se apenas nas observações visuais das fotografias e marcar dados não visíveis como ausentes.)'}

Organize todos os dados no schema JSON solicitado.`;

      const parts = [...imageParts, { text: promptText }];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'O modelo não retornou dados estruturados para análise. Tente novamente.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown> & {
        fieldProvenance?: Array<{ fieldKey: string; source: string; note: string }>;
        condition?: string;
        partZone?: string;
        yearKnown?: boolean;
        year?: number;
      };

      const validConditions = new Set(['Novo', 'Seminovo', 'Vintage']);
      const validZones = new Set([
        'bumbo',
        'caixa',
        'tons',
        'surdos',
        'aros',
        'peles',
        'canecas',
        'esteiras',
        'pes',
        'ferragens',
        'pedais',
        'pratos',
        'geral',
      ]);

      const provenanceMap: Record<string, { source: string; note: string }> = {};
      if (Array.isArray(parsed.fieldProvenance)) {
        for (const entry of parsed.fieldProvenance) {
          if (entry && typeof entry.fieldKey === 'string') {
            provenanceMap[entry.fieldKey] = {
              source: entry.source || 'nao_informado',
              note: entry.note || '',
            };
          }
        }
      }

      const normalizedYear =
        parsed.yearKnown &&
        typeof parsed.year === 'number' &&
        parsed.year >= 1920 &&
        parsed.year <= 2035
          ? Math.round(parsed.year)
          : undefined;

      res.json({
        analysis: {
          ...parsed,
          condition: validConditions.has(String(parsed.condition)) ? parsed.condition : 'Seminovo',
          partZone: validZones.has(String(parsed.partZone)) ? parsed.partZone : 'geral',
          yearKnown: Boolean(parsed.yearKnown && normalizedYear),
          year: normalizedYear,
          fieldProvenance: provenanceMap,
        },
      });
    } catch (err) {
      const errorObj = err as Error & { statusCode?: number; status?: number };
      const statusCode = errorObj.statusCode || errorObj.status || 500;
      const message =
        errorObj instanceof Error
          ? errorObj.message
          : 'Erro interno ao processar análise do produto.';
      console.error('[smart-catalog/analyze]', message);
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JM DRUMS 360° server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
