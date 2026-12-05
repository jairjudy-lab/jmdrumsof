import { useCallback, useEffect, useState } from 'react';
import {
  fetchPublicCatalogData,
  type PublicCatalogBundle,
} from '@/src/services/firestoreService';

export function useCatalog() {
  const [data, setData] = useState<PublicCatalogBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const bundle = await fetchPublicCatalogData();
      setData(bundle);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados do catálogo.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
