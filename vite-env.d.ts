import { useEffect, useState } from 'react';
import Layout, { type Page } from './components/Layout';
import Dashboard from './pages/Dashboard';
import Shipments from './pages/Shipments';
import Orders from './pages/Orders';
import Actions from './pages/Actions';
import Emails from './pages/Emails';
import Import from './pages/Import';
import Settings from './pages/Settings';
import { supabase } from './lib/supabase';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    async function loadAlertCount() {
      const { count } = await supabase
        .from('transport_shipments')
        .select('id', { count: 'exact', head: true })
        .eq('alerte', true);
      setAlertCount(count ?? 0);
    }
    loadAlertCount();
  }, []);

  function renderPage() {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'shipments': return <Shipments />;
      case 'orders': return <Orders />;
      case 'actions': return <Actions />;
      case 'emails': return <Emails />;
      case 'import': return <Import />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage} alertCount={alertCount}>
      {renderPage()}
    </Layout>
  );
}
