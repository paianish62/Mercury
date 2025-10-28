import { useState } from 'react';
import OrderForm from './components/OrderForm';
import OrderStatusFeed from './components/OrderStatusFeed';
import InventoryTable from './components/InventoryTable';
import SLOWidgets from './components/SLOWidgets';

function App() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ textAlign: 'center' }}>Mercury Dashboard</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <h2>Create Order</h2>
          <OrderForm onOrderCreated={() => setRefreshKey((k) => k + 1)} />
        </div>
        
        <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <h2>Order Status Feed</h2>
          <OrderStatusFeed key={refreshKey} />
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
          <h2>Inventory by Region</h2>
          <InventoryTable />
        </div>
      </div>

      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px' }}>
        <h2>SLO Dashboards</h2>
        <SLOWidgets />
      </div>
    </div>
  );
}

export default App;

