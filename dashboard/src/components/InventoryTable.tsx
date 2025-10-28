import { useState, useEffect } from 'react';

function InventoryTable() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [sku, setSku] = useState('');

  useEffect(() => {
    if (!sku) return;

    const fetchInventory = async () => {
      try {
        const response = await fetch(`TODO_API_URL/read/inventory?sku=${sku}`);
        const data = await response.json();
        setInventory(data.items || []);
      } catch (error) {
        console.error('Error fetching inventory:', error);
      }
    };

    fetchInventory();
  }, [sku]);

  return (
    <div>
      <input
        type="text"
        placeholder="Enter SKU"
        value={sku}
        onChange={(e) => setSku(e.target.value)}
        style={{ width: '200px', padding: '8px', marginBottom: '10px' }}
      />
      {inventory.length > 0 ? (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: '#f5f5f5' }}>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>SKU</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Region</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Quantity</th>
              <th style={{ padding: '10px', border: '1px solid #ddd' }}>Version</th>
            </tr>
          </thead>
          <tbody>
            {inventory.map((item, idx) => (
              <tr key={idx}>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.sku}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.region}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.quantity}</td>
                <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.version}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Enter a SKU to view inventory</p>
      )}
    </div>
  );
}

export default InventoryTable;

