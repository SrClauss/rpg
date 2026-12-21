import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRouter } from './router/AppRouter';
import { useAuthStore } from './stores/useAuthStore';
import { useBillingStore } from './stores/useBillingStore';
import { useI18nStore } from './stores/useI18nStore';

export default function App() {
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const fetchCatalog = useBillingStore((s) => s.fetchCatalog);
  const locale = useI18nStore((s) => s.locale);

  useEffect(() => {
    void bootstrap();
    void fetchCatalog();
  }, [bootstrap, fetchCatalog]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale === 'pt' ? 'pt-BR' : locale === 'es' ? 'es' : 'en';
    }
  }, [locale]);

  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}
