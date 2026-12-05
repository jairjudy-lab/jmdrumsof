import { STORE_INFO } from '@/src/config/store';

export type WhatsAppContextType =
  | 'product_interest'
  | 'quote_request'
  | 'technical_question'
  | 'service_request'
  | 'availability_check'
  | 'quote_reply'
  | 'general';

interface BuildWhatsAppParams {
  context: WhatsAppContextType;
  productName?: string;
  brand?: string;
  model?: string;
  condition?: string;
  protocol?: string;
  instrumentType?: string;
  originScreen?: string;
  customNote?: string;
  targetPhone?: string;
}

export function buildWhatsAppUrl(params: BuildWhatsAppParams): string {
  const cleanPhone = (params.targetPhone || STORE_INFO.whatsappNumber).replace(/\D/g, '');
  const phone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;

  const lines: string[] = [];

  switch (params.context) {
    case 'product_interest':
      lines.push('Olá, equipe JM Drums ABC! Tenho interesse em um item do catálogo:');
      if (params.productName) lines.push(`Produto: ${params.productName}`);
      if (params.brand || params.model) {
        lines.push(`Marca/Modelo: ${[params.brand, params.model].filter(Boolean).join(' ')}`);
      }
      if (params.condition) lines.push(`Condição: ${params.condition}`);
      break;

    case 'availability_check':
      lines.push('Olá, equipe JM Drums ABC! Gostaria de confirmar a disponibilidade atual:');
      if (params.productName) lines.push(`Item: ${params.productName}`);
      if (params.brand || params.model) {
        lines.push(`Marca/Modelo: ${[params.brand, params.model].filter(Boolean).join(' ')}`);
      }
      break;

    case 'quote_request':
      lines.push('Olá, equipe JM Drums ABC! Gostaria de solicitar um orçamento:');
      if (params.productName) lines.push(`Referência: ${params.productName}`);
      if (params.protocol) lines.push(`Protocolo: ${params.protocol}`);
      if (params.customNote) lines.push(`Detalhes: ${params.customNote}`);
      break;

    case 'service_request':
      lines.push('Olá, equipe Oficina JM Drums! Preciso de atendimento para manutenção:');
      if (params.instrumentType) lines.push(`Instrumento: ${params.instrumentType}`);
      if (params.protocol) lines.push(`Protocolo da OS: ${params.protocol}`);
      if (params.customNote) lines.push(`Serviço: ${params.customNote}`);
      break;

    case 'technical_question':
      lines.push('Olá, equipe JM Drums ABC! Tenho uma dúvida técnica:');
      if (params.productName) lines.push(`Sobre: ${params.productName}`);
      if (params.customNote) lines.push(`Pergunta: ${params.customNote}`);
      break;

    case 'quote_reply':
      lines.push('Olá! Aqui é a equipe da JM Drums ABC referente ao seu orçamento.');
      if (params.protocol) lines.push(`Protocolo: ${params.protocol}`);
      if (params.productName) lines.push(`Item: ${params.productName}`);
      if (params.customNote) lines.push(params.customNote);
      break;

    default:
      lines.push('Olá, equipe JM Drums ABC! Vim pela plataforma JM DRUMS 360° e gostaria de atendimento.');
      break;
  }

  if (params.originScreen) {
    lines.push(`Origem: ${params.originScreen}`);
  }

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${phone}?text=${encoded}`;
}
