import React, { useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, MessageCircle, Wrench } from 'lucide-react';
import { SERVICE_ORDER_STATUSES } from '@/src/config/store';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  createServiceOrder,
  fetchUserServiceOrders,
} from '@/src/services/firestoreService';
import {
  uploadValidatedImage,
  validateImageFile,
} from '@/src/services/storageService';
import type { ServiceOrder } from '@/src/types/domain';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

const INSTRUMENT_TYPES = [
  'Bateria completa',
  'Caixa',
  'Bumbo',
  'Tom / Surdo',
  'Prato',
  'Pedal simples / duplo',
  'Ferragem / Estante',
  'Instrumento Vintage',
];

export function WorkshopPage() {
  const { firebaseUser, profile, signInWithGoogle } = useAuth();
  const [instrumentType, setInstrumentType] = useState('Caixa');
  const [brandModel, setBrandModel] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [desiredService, setDesiredService] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<ServiceOrder | null>(null);
  const [myOrders, setMyOrders] = useState<ServiceOrder[]>([]);

  useEffect(() => {
    if (profile) {
      if (!customerName) setCustomerName(profile.displayName || '');
      if (!customerPhone) setCustomerPhone(profile.phone || '');
      if (!customerEmail) setCustomerEmail(profile.email || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!firebaseUser) {
      setMyOrders([]);
      return;
    }
    fetchUserServiceOrders(firebaseUser.uid)
      .then(setMyOrders)
      .catch(() => {});
  }, [firebaseUser, createdOrder]);

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const files = Array.from(e.target.files || []).slice(0, 5);
    for (const f of files) {
      const err = validateImageFile(f);
      if (err) {
        setFileError(err);
        return;
      }
    }
    setSelectedFiles(files);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        try {
          const res = await uploadValidatedImage(
            file,
            `service_orders/${firebaseUser.uid}`,
          );
          uploadedUrls.push(res.url);
        } catch {
          // If Firebase Storage bucket isn't active yet, continue cleanly and warn user
          setSubmitError(
            'As fotos não puderam ser enviadas ao Storage agora, mas você pode enviá-las diretamente pelo WhatsApp junto ao protocolo.',
          );
        }
      }

      const os = await createServiceOrder({
        userId: firebaseUser.uid,
        customerName: customerName || profile?.displayName || 'Cliente',
        customerPhone,
        customerEmail: customerEmail || firebaseUser.email || '',
        instrumentType,
        brandModel,
        problemDescription,
        desiredService,
        imageUrls: uploadedUrls,
      });

      setCreatedOrder(os);
      setBrandModel('');
      setProblemDescription('');
      setDesiredService('');
      setSelectedFiles([]);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Erro ao registrar ordem de serviço.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="border-b border-zinc-800 pb-6 space-y-2 max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-wider text-red-400">
          Oficina JM Drums · São Caetano do Sul
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Manutenção, Regulagem e Restauração
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Solicite avaliação técnica para sua bateria, caixa, pedal ou ferragem. Gere um número de protocolo e acompanhe cada etapa até a retirada na loja.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Service Order Form */}
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-xl border border-zinc-800 bg-[#141418] space-y-6">
          <div className="flex items-center gap-3">
            <Wrench className="w-5 h-5 text-red-500" />
            <h2 className="font-display text-2xl font-bold text-white">
              Nova Solicitação de Serviço
            </h2>
          </div>

          {createdOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-lg bg-emerald-950/35 border border-emerald-800/60 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  Solicitação registrada na Oficina JM Drums
                </div>
                <p className="font-mono text-lg font-bold text-white tabular-nums">
                  Protocolo: {createdOrder.protocol}
                </p>
                <p className="text-xs text-zinc-300">
                  Status inicial: {createdOrder.status}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={buildWhatsAppUrl({
                    context: 'service_request',
                    instrumentType: `${createdOrder.instrumentType} (${createdOrder.brandModel || 'Sem marca informada'})`,
                    protocol: createdOrder.protocol,
                    customNote: createdOrder.desiredService,
                    originScreen: '/oficina',
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar fotos / detalhes no WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setCreatedOrder(null)}
                  className="px-4 py-2.5 rounded-md border border-zinc-700 text-zinc-200 hover:bg-zinc-900 text-sm font-medium"
                >
                  Nova solicitação
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!firebaseUser && (
                <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-800 space-y-3">
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Para gerar seu número de protocolo e acompanhar as 10 etapas da manutenção em tempo real, entre com sua conta Google.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                    >
                      Entrar com Google
                    </button>
                    <a
                      href={buildWhatsAppUrl({
                        context: 'service_request',
                        instrumentType,
                        customNote: desiredService || problemDescription,
                        originScreen: '/oficina',
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Atendimento rápido no WhatsApp
                    </a>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    1. Tipo de instrumento
                  </label>
                  <select
                    value={instrumentType}
                    onChange={(e) => setInstrumentType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
                  >
                    {INSTRUMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Marca e modelo
                  </label>
                  <input
                    type="text"
                    value={brandModel}
                    onChange={(e) => setBrandModel(e.target.value)}
                    placeholder="Ex: Pearl Export, Mapex Black Panther"
                    className="w-full px-3 py-2.5 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  2. Informe o problema identificado
                </label>
                <textarea
                  required
                  rows={3}
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  placeholder="Ex: Caneca espanada, automático da esteira travando, borda irregular, folga no eixo do pedal..."
                  className="w-full px-3 py-2.5 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">
                  3. Descreva o serviço desejado
                </label>
                <textarea
                  required
                  rows={2}
                  value={desiredService}
                  onChange={(e) => setDesiredService(e.target.value)}
                  placeholder="Ex: Revisão completa, troca de peles, polimento de ferragens e afinação."
                  className="w-full px-3 py-2.5 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  4. Enviar fotografias (JPG, PNG ou WEBP · até 5 fotos de 5 MB)
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-md border border-dashed border-zinc-700 bg-zinc-950 hover:border-zinc-500 cursor-pointer text-xs text-zinc-300">
                  <ImagePlus className="w-4 h-4 text-red-500" />
                  <span>
                    {selectedFiles.length > 0
                      ? `${selectedFiles.length} foto(s) selecionada(s)`
                      : 'Selecionar fotos do instrumento'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileSelection}
                    className="hidden"
                  />
                </label>
                {fileError && <p className="text-xs text-red-400 mt-1">{fileError}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    5. Seu nome
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </div>
              </div>

              {submitError && <p className="text-xs text-amber-400">{submitError}</p>}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={!firebaseUser || submitting}
                  className="w-full py-3 rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
                >
                  {submitting
                    ? 'Registrando ordem de serviço...'
                    : 'Solicitar orçamento e gerar protocolo'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Workflow & Live User Orders */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
            <h2 className="font-display text-xl font-bold text-white">
              Etapas da Oficina JM Drums
            </h2>
            <ol className="space-y-2 text-xs text-zinc-300">
              {SERVICE_ORDER_STATUSES.map((st, idx) => (
                <li key={st} className="flex items-center gap-3">
                  <span className="font-mono text-zinc-500 w-5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{st}</span>
                </li>
              ))}
            </ol>
          </div>

          {firebaseUser && (
            <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
              <h2 className="font-display text-xl font-bold text-white">
                Suas Ordens de Serviço
              </h2>
              {myOrders.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Você ainda não possui ordens de serviço registradas nesta conta.
                </p>
              ) : (
                <div className="space-y-3">
                  {myOrders.map((os) => (
                    <div
                      key={os.id}
                      className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-950 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-white tabular-nums">
                          {os.protocol}
                        </span>
                        <span className="text-xs font-medium text-red-400">
                          {os.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 font-medium">
                        {os.instrumentType} {os.brandModel ? `· ${os.brandModel}` : ''}
                      </p>
                      <p className="text-xs text-zinc-500 line-clamp-2">
                        {os.desiredService}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
