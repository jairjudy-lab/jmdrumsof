import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { createQuote } from '@/src/services/firestoreService';
import type { Product, Quote } from '@/src/types/domain';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

interface QuoteModalProps {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
  defaultSubject?: string;
}

export function QuoteModal({
  open,
  onClose,
  product,
  defaultSubject,
}: QuoteModalProps) {
  const { firebaseUser, profile, signInWithGoogle } = useAuth();
  const [customerName, setCustomerName] = useState(profile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(
    profile?.email || firebaseUser?.email || '',
  );
  const [subject, setSubject] = useState(
    defaultSubject || (product ? `Orçamento: ${product.name}` : 'Solicitação de orçamento'),
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdQuote, setCreatedQuote] = useState<Quote | null>(null);

  useEffect(() => {
    if (open) {
      setSubject(
        defaultSubject || (product ? `Orçamento: ${product.name}` : 'Solicitação de orçamento'),
      );
      setCreatedQuote(null);
      setError(null);
      setMessage('');
    }
  }, [open, product, defaultSubject]);

  if (!open) return null;

  const effectiveName = customerName || profile?.displayName || '';
  const effectiveEmail = customerEmail || profile?.email || firebaseUser?.email || '';
  const effectivePhone = customerPhone || profile?.phone || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setError(null);
    setSubmitting(true);
    try {
      const quote = await createQuote({
        userId: firebaseUser.uid,
        customerName: effectiveName || 'Cliente JM Drums',
        customerPhone: effectivePhone || 'Não informado',
        customerEmail: effectiveEmail,
        productId: product?.id,
        productName: product?.name,
        subject,
        message,
      });
      setCreatedQuote(quote);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível registrar seu orçamento. Tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappLink = buildWhatsAppUrl({
    context: 'quote_request',
    productName: product?.name || subject,
    brand: product?.brandName,
    model: product?.model,
    protocol: createdQuote?.protocol,
    customNote: message || undefined,
    originScreen: product ? `/produto/${product.id}` : '/catalogo',
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-lg bg-[#141418] border border-zinc-800 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Solicitar Orçamento
            </h2>
            {product && (
              <p className="text-xs text-zinc-400 mt-0.5">{product.name}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdQuote ? (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-3 p-4 rounded-md bg-emerald-950/40 border border-emerald-800/60">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Solicitação registrada com sucesso
                </p>
                <p className="text-xs text-zinc-300 font-mono tabular-nums">
                  Protocolo: {createdQuote.protocol}
                </p>
                <p className="text-xs text-zinc-400">
                  Você pode acompanhar o retorno na sua Área do Cliente ou agilizar o atendimento pelo WhatsApp.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Abrir no WhatsApp
              </a>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-md border border-zinc-700 text-zinc-200 hover:bg-zinc-800 text-sm font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!firebaseUser && (
              <div className="p-4 rounded-md bg-zinc-900 border border-zinc-800 space-y-3">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Entre com sua conta Google para gerar um número de protocolo e acompanhar o histórico do orçamento, ou envie sua dúvida diretamente no WhatsApp.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
                  >
                    Entrar com Google
                  </button>
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Abrir no WhatsApp
                  </a>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={effectiveName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  WhatsApp / Telefone
                </label>
                <input
                  type="tel"
                  required
                  value={effectivePhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                E-mail
              </label>
              <input
                type="email"
                required
                value={effectiveEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="voce@email.com"
                className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Assunto
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Detalhes da solicitação
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Informe medidas desejadas, condições de pagamento ou dúvidas técnicas..."
                className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-emerald-700 text-emerald-400 hover:bg-emerald-950/50 text-xs font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                Falar pelo WhatsApp
              </a>
              <button
                type="submit"
                disabled={!firebaseUser || submitting}
                className="px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
              >
                {submitting ? 'Registrando...' : 'Enviar orçamento'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
