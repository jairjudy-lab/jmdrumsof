import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Download,
  Instagram,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { STORE_INFO } from '@/src/config/store';
import { useAuth } from '@/src/contexts/AuthContext';
import { useOnlineStatus, usePWAInstall } from '@/src/hooks/usePWAInstall';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

export function Layout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, isStaff } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const navLinks = [
    { to: '/catalogo', label: 'Catálogo' },
    { to: '/vintage', label: 'Vintage' },
    { to: '/oficina', label: 'Oficina' },
    { to: '/pecas', label: 'Peças' },
    { to: '/conteudo', label: 'Conteúdo' },
  ];

  const primaryAccountLink = firebaseUser
    ? isStaff
      ? { to: '/admin', label: 'Painel Admin' }
      : { to: '/conta', label: 'Minha Conta' }
    : { to: '/conta', label: 'Entrar' };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      {/* Top Bar Contract: 1-line Brand — 5 single-line nav links — 1 primary action */}
      <header className="sticky top-0 z-40 h-16 bg-[#09090B]/95 border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            JM <span className="text-red-500">DRUMS</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-white border-red-600'
                      : 'border-transparent hover:text-white hover:border-zinc-700'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={primaryAccountLink.to}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isStaff ? <ShieldCheck className="w-4 h-4" /> : <User className="w-4 h-4" />}
              {primaryAccountLink.label}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              className="md:hidden p-2.5 rounded-md border border-zinc-800 text-zinc-200 hover:bg-zinc-900 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#141418] border-b border-zinc-800 px-4 py-4 space-y-2">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-3 rounded-md text-sm font-medium text-zinc-200 hover:bg-zinc-800"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-zinc-800 flex flex-col gap-2">
              <Link
                to="/conta"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-3 rounded-md text-sm font-medium text-zinc-200 hover:bg-zinc-800"
              >
                Área do Cliente
              </Link>
              {isStaff && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-md text-sm font-semibold text-red-400 hover:bg-zinc-800"
                >
                  Painel Administrativo
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#0C0C0F] text-zinc-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <p className="font-display text-2xl font-extrabold tracking-tight text-white">
              JM <span className="text-red-500">DRUMS</span> ABC
            </p>
            <p className="text-sm leading-relaxed text-zinc-400">
              Showroom especializado em baterias acústicas novas, seminovas e vintage, caixas,
              pratos, peças de reposição e oficina própria de luthieria.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Instalar App (PWA)
                </button>
              )}
              {!isInstalled && isIOS && (
                <button
                  type="button"
                  onClick={() => setShowIosGuide(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-zinc-700 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Instalar no iPhone
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Navegação
            </h3>
            <ul className="space-y-2">
              <li>
                <Link to="/catalogo" className="hover:text-white transition-colors">
                  Catálogo de Instrumentos
                </Link>
              </li>
              <li>
                <Link to="/vintage" className="hover:text-white transition-colors">
                  Seminovos &amp; Vintage
                </Link>
              </li>
              <li>
                <Link to="/oficina" className="hover:text-white transition-colors">
                  Oficina e Manutenção
                </Link>
              </li>
              <li>
                <Link to="/pecas" className="hover:text-white transition-colors">
                  Explorador de Peças
                </Link>
              </li>
              <li>
                <Link to="/conteudo" className="hover:text-white transition-colors">
                  Vídeos e Demonstrações
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Atendimento e Loja Física
            </h3>
            <p className="flex items-start gap-2.5 text-zinc-400">
              <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{STORE_INFO.address}</span>
            </p>
            <p className="flex items-center gap-2.5 text-zinc-400 tabular-nums">
              <Phone className="w-4 h-4 text-red-500 shrink-0" />
              <span>{STORE_INFO.phone}</span>
            </p>
            <p className="text-xs text-zinc-500">{STORE_INFO.storeHours}</p>
            <a
              href={STORE_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-zinc-300 hover:text-white transition-colors pt-1"
            >
              <Instagram className="w-4 h-4 text-red-500" />
              <span>{STORE_INFO.instagramHandle}</span>
            </a>
          </div>
        </div>

        <div className="border-t border-zinc-900 py-4 px-4 sm:px-6 lg:px-8 text-xs text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
          <span>© {new Date().getFullYear()} JM Drums ABC · Todos os direitos reservados.</span>
          <Link to="/admin" className="hover:text-zinc-300 transition-colors">
            Acesso Administrativo
          </Link>
        </div>
      </footer>

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md bg-amber-600 px-3 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-4 h-4" />
          Sem conexão — exibindo conteúdo em cache.
        </div>
      )}

      {/* Floating WhatsApp CTA */}
      <a
        href={buildWhatsAppUrl({
          context: 'general',
          originScreen: typeof window !== 'undefined' ? window.location.pathname : '/',
        })}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar com JM Drums ABC no WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-xl transition-transform hover:-translate-y-0.5 min-h-[44px]"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline whitespace-nowrap">WhatsApp</span>
      </a>

      {/* iOS PWA Install Modal */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#141418] border border-zinc-800 p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-white">
              Instalar JM DRUMS no iPhone/iPad
            </h3>
            <p className="text-sm text-zinc-300 leading-relaxed">
              1. Toque no botão <strong>Compartilhar</strong> na barra do Safari.
              <br />
              2. Role até <strong>Adicionar à Tela de Início</strong> e confirme.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-medium"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
