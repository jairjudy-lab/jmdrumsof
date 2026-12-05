import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { Layout } from '@/src/components/Layout';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { AccountPage } from '@/src/pages/AccountPage';
import { AdminPage } from '@/src/pages/AdminPage';
import { CatalogPage } from '@/src/pages/CatalogPage';
import { ContentPage } from '@/src/pages/ContentPage';
import { HomePage } from '@/src/pages/HomePage';
import { PartsExplorerPage } from '@/src/pages/PartsExplorerPage';
import { ProductDetailPage } from '@/src/pages/ProductDetailPage';
import { VintagePage } from '@/src/pages/VintagePage';
import { WorkshopPage } from '@/src/pages/WorkshopPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/catalogo" element={<CatalogPage />} />
              <Route path="/produto/:id" element={<ProductDetailPage />} />
              <Route path="/vintage" element={<VintagePage />} />
              <Route path="/oficina" element={<WorkshopPage />} />
              <Route path="/pecas" element={<PartsExplorerPage />} />
              <Route path="/conteudo" element={<ContentPage />} />
              <Route path="/conta" element={<AccountPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
