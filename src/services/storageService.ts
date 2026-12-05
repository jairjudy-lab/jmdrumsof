import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '@/src/lib/firebase';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB (preserva originais em alta resolução)

export interface UploadResult {
  url: string;
  fileName: string;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return `Formato inválido (${file.type || 'desconhecido'}). Envie apenas JPG, PNG ou WEBP.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `Arquivo "${file.name}" excede o limite de 15 MB.`;
  }
  return null;
}

export async function uploadValidatedImage(
  file: File,
  folderPath: string,
): Promise<UploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${folderPath}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  try {
    await uploadBytes(storageRef, file, {
      contentType: file.type,
    });

    const url = await getDownloadURL(storageRef);
    return { url, fileName: safeName };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes('storage/unknown') ||
      msg.includes('storage/bucket-not-found') ||
      msg.includes('404') ||
      msg.includes('Not Found')
    ) {
      throw new Error(
        'O bucket do Firebase Storage ainda não foi ativado neste projeto Firebase (404). Ative o Firebase Storage no Console do Firebase ou utilize os arquivos originais já hospedados.',
      );
    }
    if (msg.includes('storage/unauthorized')) {
      throw new Error(
        'Sem permissão no Firebase Storage para enviar arquivos. Verifique se você está autenticado como equipe/administrador e se as regras de Storage foram publicadas.',
      );
    }
    throw err;
  }
}
