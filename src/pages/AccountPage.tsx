import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  LogOut,
  MessageCircle,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { ProductCard, formatCurrencyBRL } from '@/src/components/ProductCard';
import { useAuth } from '@/src/contexts/AuthContext';
import { useCatalog } from '@/src/hooks/useCatalog';
import {
  fetchUserFavorites,
  fetchUserOrders,
  fetchUserQuotes,
  fetchUserServiceOrders,
  respondClientServiceApproval,
  toggleFavoriteProduct,
} from '@/src/services/firestoreService';
import type { Favorite, Order, Product, Quote, ServiceOrder } from '@/src/types/domain';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

export function AccountPage() {
  const {
    firebaseUser,
    profile,
    role,
    isStaff,
    loading,
    authError,
    signInWithGoogle,
    logout,
    updateProfileInfo,
  } = useAuth();
  const { data: catalogData } = useCatalog();

  const [activeTab, setActiveTab] = useState<'perfil' | 'favoritos' | 'orcamentos' | 'servicos' | 'pedidos'>('servicos');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setCity(profile.city || '');
    }
  }, [profile]);

  const loadAccountRecords = async (uid: string) => {
    const [favs, qts, osList, ordList] = await Promise.all([
      fetchUserFavorites(uid).catch(() => []),
      fetchUserQuotes(uid).catch(() => []),
      fetchUserServiceOrders(uid).catch(() => []),
      fetchUserOrders(uid).catch(() => []),
    ]);
    setFavorites(favs);
    setQuotes(qts);
    setServiceOrders(osList);
    setOrders(ordList);
  };

  useEffect(() => {
    if (firebaseUser) {
      loadAccountRecords(firebaseUser.uid);
    }
  }, [firebaseUser]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="h-64 rounded-xl bg-[#141418] border border-zinc-800 animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] space-y-6 text-center">
          <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
            <UserIcon className="w-6 h-6 text-red-500" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-white">
              Área do Cliente JM Drums
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Acesse com sua conta Google para acompanhar orçamentos, ordens de serviço da oficina, favoritos e dados de contato. A navegação pelo catálogo permanece livre sem login.
            </p>
          </div>
          {authError && (
            <p className="text-xs text-red-400 bg-red-950/30 border border-red-900/60 p-3 rounded-md">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors"
          >
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await updateProfileInfo({ displayName, phone, city });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRemoveFavorite = async (product: Product) => {
    const existing = favorites.find((f) => f.productId === product.id);
    if (!existing) return;
    await toggleFavoriteProduct(firebaseUser.uid, product.id, existing);
    setFavorites((prev) => prev.filter((f) => f.id !== existing.id));
  };

  const handleClientDecision = async (
    order: ServiceOrder,
    decision: 'Serviço aprovado' | 'Cancelado',
  ) => {
    await respondClientServiceApproval({
      order,
      userId: firebaseUser.uid,
      userName: profile?.displayName || firebaseUser.email || 'Cliente',
      decision,
    });
    await loadAccountRecords(firebaseUser.uid);
  };

  const favoriteProducts = (catalogData?.products ?? []).filter((p) =>
    favorites.some((f) => f.productId === p.id),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-mono text-zinc-400">
            {firebaseUser.email} · Perfil: {role}
          </p>
          <h1 className="font-display text-4xl font-bold text-white">
            Olá, {profile?.displayName || 'Baterista'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isStaff && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
            >
              <ShieldCheck className="w-4 h-4" />
              Painel Administrativo
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-800 bg-[#141418] hover:bg-zinc-900 text-zinc-300 text-xs font-medium"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {(
          [
            { id: 'servicos', label: `Oficina (${serviceOrders.length})` },
            { id: 'orcamentos', label: `Orçamentos (${quotes.length})` },
            { id: 'favoritos', label: `Favoritos (${favorites.length})` },
            { id: 'perfil', label: 'Meus Dados' },
            ...(catalogData?.settings.transactionalCommerceEnabled || orders.length > 0
              ? [{ id: 'pedidos' as const, label: `Pedidos (${orders.length})` }]
              : []),
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === tab.id
                ? 'bg-red-600 text-white'
                : 'bg-[#141418] text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Serviços da Oficina */}
      {activeTab === 'servicos' && (
        <div className="space-y-4">
          {serviceOrders.length === 0 ? (
            <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] space-y-3">
              <p className="text-sm text-zinc-300">
                Nenhuma ordem de serviço aberta no momento.
              </p>
              <Link
                to="/oficina"
                className="inline-block px-4 py-2 rounded-md bg-red-600 text-white text-xs font-semibold"
              >
                Solicitar manutenção na Oficina
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {serviceOrders.map((os) => (
                <div
                  key={os.id}
                  className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs text-zinc-400 tabular-nums">
                        {os.protocol}
                      </p>
                      <h2 className="font-display text-2xl font-bold text-white">
                        {os.instrumentType} {os.brandModel ? `· ${os.brandModel}` : ''}
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-red-400">{os.status}</span>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed">
                    <strong>Serviço solicitado:</strong> {os.desiredService}
                  </p>

                  {os.estimatedValue !== undefined && (
                    <p className="text-sm font-mono font-semibold text-emerald-400 tabular-nums">
                      Valor estimado: {formatCurrencyBRL(os.estimatedValue)}
                    </p>
                  )}

                  {os.workPerformed && (
                    <p className="text-xs text-zinc-400">
                      <strong>Serviço executado:</strong> {os.workPerformed}
                    </p>
                  )}

                  {os.status === 'Aguardando aprovação' && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleClientDecision(os, 'Serviço aprovado')}
                        className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                      >
                        Aprovar orçamento
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClientDecision(os, 'Cancelado')}
                        className="px-4 py-2 rounded-md border border-zinc-700 text-zinc-300 hover:bg-zinc-900 text-xs font-medium"
                      >
                        Cancelar solicitação
                      </button>
                    </div>
                  )}

                  <div className="pt-3 border-t border-zinc-800 space-y-2">
                    <p className="text-xs font-semibold text-zinc-400">Histórico</p>
                    <ul className="space-y-1.5 text-xs text-zinc-400">
                      {(os.history || []).map((h, i) => (
                        <li key={i} className="flex justify-between gap-2">
                          <span>
                            <strong className="text-zinc-200">{h.status}</strong> — {h.note}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-500 shrink-0 tabular-nums">
                            {new Date(h.timestamp).toLocaleDateString('pt-BR')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Orçamentos */}
      {activeTab === 'orcamentos' && (
        <div className="space-y-4">
          {quotes.length === 0 ? (
            <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] text-sm text-zinc-400">
              Você ainda não enviou solicitações de orçamento.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {quotes.map((q) => (
                <div
                  key={q.id}
                  className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-zinc-400 tabular-nums">
                        {q.protocol}
                      </p>
                      <h3 className="text-base font-semibold text-white">{q.subject}</h3>
                    </div>
                    <span className="text-xs font-semibold text-red-400">{q.status}</span>
                  </div>
                  <p className="text-xs text-zinc-300">{q.message}</p>
                  {q.quotedValue !== undefined && q.quotedValue > 0 && (
                    <p className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                      Valor proposto: {formatCurrencyBRL(q.quotedValue)}
                    </p>
                  )}
                  {q.adminNotes && (
                    <p className="text-xs text-zinc-400">
                      <strong>Resposta da loja:</strong> {q.adminNotes}
                    </p>
                  )}
                  <a
                    href={buildWhatsAppUrl({
                      context: 'quote_request',
                      productName: q.productName || q.subject,
                      protocol: q.protocol,
                      originScreen: '/conta',
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 pt-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Conversar no WhatsApp sobre este protocolo
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Favoritos */}
      {activeTab === 'favoritos' && (
        <div>
          {favoriteProducts.length === 0 ? (
            <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] text-sm text-zinc-400">
              Nenhum produto favoritado ainda.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {favoriteProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorite
                  onToggleFavorite={handleRemoveFavorite}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Perfil */}
      {activeTab === 'perfil' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
        >
          <h2 className="font-display text-2xl font-bold text-white">Editar Perfil</h2>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Nome completo
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              WhatsApp / Telefone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 99999-9999"
              className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Cidade
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="São Caetano do Sul"
              className="w-full px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
            >
              {savingProfile ? 'Salvando...' : 'Salvar alterações'}
            </button>
            {profileSaved && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                Dados atualizados
              </span>
            )}
          </div>
        </form>
      )}

      {/* Tab: Pedidos (when enabled) */}
      {activeTab === 'pedidos' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] text-sm text-zinc-400">
              Nenhum pedido registrado.
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-5 rounded-xl border border-zinc-800 bg-[#141418] flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-xs text-zinc-400 tabular-nums">
                      {ord.protocol}
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {ord.items.length} item(ns) · {ord.status}
                    </p>
                  </div>
                  <p className="font-mono text-sm font-bold text-white tabular-nums">
                    {formatCurrencyBRL(ord.totalValue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
