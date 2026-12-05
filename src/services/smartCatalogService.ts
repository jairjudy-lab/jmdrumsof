import type { Brand, Category, SmartCatalogAnalysis } from '@/src/types/domain';

export interface AnalysisImagePayload {
  mimeType: string;
  base64: string;
  fileName?: string;
}

const VISION_REENCODE_THRESHOLD_BYTES = 2 * 1024 * 1024; // 2MB (apenas para payload de análise; original fica intacto)
const VISION_MAX_EDGE_PX = 1600;

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler arquivo de imagem.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo de imagem.'));
    reader.readAsDataURL(blob);
  });
}

function downscaleForVisionOnly(file: File): Promise<AnalysisImagePayload> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, VISION_MAX_EDGE_PX / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Contexto gráfico indisponível para preparar imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        URL.revokeObjectURL(objectUrl);
        resolve({
          mimeType: 'image/jpeg',
          base64: dataUrl.split(',')[1] || '',
          fileName: file.name,
        });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Não foi possível processar a imagem "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

/**
 * Prepara uma cópia leve para envio à análise visual sem alterar o arquivo original em alta resolução.
 */
export async function prepareFileForAnalysis(file: File): Promise<AnalysisImagePayload> {
  if (file.size <= VISION_REENCODE_THRESHOLD_BYTES) {
    const dataUrl = await readBlobAsDataUrl(file);
    return {
      mimeType: file.type || 'image/jpeg',
      base64: dataUrl.split(',')[1] || '',
      fileName: file.name,
    };
  }
  return downscaleForVisionOnly(file);
}

export async function readImageDimensions(
  file: File,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export async function prepareRemoteUrlForAnalysis(url: string): Promise<AnalysisImagePayload | null> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) return null;
    const file = new File([blob], 'remote-photo.jpg', { type: blob.type });
    return await prepareFileForAnalysis(file);
  } catch {
    return null;
  }
}

export async function analyzeSmartProduct(params: {
  idToken: string;
  images: AnalysisImagePayload[];
  technicalSheet: string;
  existingCategories: Array<Pick<Category, 'id' | 'name'>>;
  existingBrands: Array<Pick<Brand, 'id' | 'name'>>;
}): Promise<SmartCatalogAnalysis> {
  const response = await fetch('/api/smart-catalog/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      images: params.images,
      technicalSheet: params.technicalSheet,
      existingCategories: params.existingCategories.map((c) => ({ id: c.id, name: c.name })),
      existingBrands: params.existingBrands.map((b) => ({ id: b.id, name: b.name })),
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    analysis?: SmartCatalogAnalysis;
    error?: string;
  };

  if (!response.ok || !payload.analysis) {
    throw new Error(
      payload.error || `Falha na análise do produto (HTTP ${response.status}).`,
    );
  }

  return payload.analysis;
}
