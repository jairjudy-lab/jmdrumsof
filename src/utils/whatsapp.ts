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
  configurationLabel?: string;
  formattedPrice?: string;
  directMessage?: string;
  productUrl?: string;
  isProvisionalPrice?: boolean;
  protocol?: string;
  instrumentType?: string;
  originScreen?: string;
  customNote?: string;
  targetPhone?: string;
}

export function buildWhatsAppUrl(params: BuildWhatsAppParams): string {
  const cleanPhone = (params.targetPhone || STORE_INFO.whatsappNumber).replace(/\D/g, '');
  const phone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;

  if (params.directMessage && params.directMessage.trim()) {
    const baseDirect = params.directMessage.trim();
    const fullDirect =
      params.productUrl && !baseDirect.includes(params.productUrl)
        ? `${baseDirect}\nLink do produto: ${params.productUrl}`
        : baseDirect;
    const encodedDirect = encodeURIComponent(fullDirect);
    return `https://wa.me/${phone}?text=${encodedDirect}`;
  }

  const lines: string[] = [];

  switch (params.context) {
    case 'product_interest': {
      const priceText = params.formattedPrice
        ? `, anunciada por ${params.formattedPrice}`
        : '';
      const configText = params.configurationLabel
        ? ` na configuração ${params.configurationLabel}`
        : '';
      if (params.productName) {
        lines.push(
          `Olá! Estou acessando o catálogo da JM DRUMS ABC e tenho interesse em ${params.productName}${configText}${priceText}. Gostaria de consultar a disponibilidade e as condições de pagamento.`,
        );
      } else {
        lines.push('Olá, equipe JM Drums ABC! Tenho interesse em um item do catálogo:');
      }
      if (params.brand || params.model) {
        lines.push(`Marca/Modelo: ${[params.brand, params.model].filter(Boolean).join(' ')}`);
      }
      if (params.configurationLabel) {
        lines.push(`Configuração selecionada: ${params.configurationLabel}`);
      }
      if (params.formattedPrice) {
        lines.push(`Valor anunciado: ${params.formattedPrice}`);
      }
      if (params.condition) lines.push(`Condição: ${params.condition}`);
      if (params.isProvisionalPrice) {
        lines.push(
          'Observação: Produto com preço provisório de referência — gostaria de confirmar o valor antes de concluir a negociação.',
        );
      }
      if (params.productUrl) {
        lines.push(`Link do produto: ${params.productUrl}`);
      }
      break;
    }

    case 'availability_check':
      lines.push('Olá! Estou acessando o catálogo da JM DRUMS ABC e gostaria de consultar a disponibilidade e as condições de pagamento:');
      if (params.productName) lines.push(`Item: ${params.productName}`);
      if (params.brand || params.model) {
        lines.push(`Marca/Modelo: ${[params.brand, params.model].filter(Boolean).join(' ')}`);
      }
      if (params.configurationLabel) lines.push(`Configuração selecionada: ${params.configurationLabel}`);
      if (params.formattedPrice) lines.push(`Valor: ${params.formattedPrice}`);
      if (params.condition) lines.push(`Condição: ${params.condition}`);
      if (params.isProvisionalPrice) {
        lines.push(
          'Observação: Produto com preço provisório de referência — gostaria de confirmar o valor antes de concluir a negociação.',
        );
      }
      if (params.productUrl) {
        lines.push(`Link do produto: ${params.productUrl}`);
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

  if (params.originScreen && params.context !== 'product_interest') {
    lines.push(`Origem: ${params.originScreen}`);
  }

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${phone}?text=${encoded}`;
}
