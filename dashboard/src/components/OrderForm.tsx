import { useState } from 'react';

interface OrderFormProps {
  onOrderCreated: () => void;
}

function OrderForm({ onOrderCreated }: OrderFormProps) {
  const [userId, setUserId] = useState('');
  const [items, setItems] = useState([{ sku: '', quantity: 0, price: 0 }]);
  const [loading, setLoading] = useState(false);

  const addItem = () => {
    setItems([...items, { sku: '', quantity: 0, price: 0 }]);
  };

  const updateItem = (index: number, field: string, value: string | number) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const idempotencyKey = crypto.randomUUID();
      const response = await fetch('TODO_API_URL/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({ userId, items }),
      });

      if (response.ok) {
        onOrderCreated();
        setUserId('');
        setItems([{ sku: '', quantity: 0, price: 0 }]);
      }
    } catch (error) {
      console.error('Error creating order:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ marginBottom: '10px' }}>
        <label>User ID:</label>
        <input
          type="text"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          required
          style={{ width: '100%', padding: '8px' }}
        />
      </div>

      {items.map((item, index) => (
        <div key={index} style={{ marginBottom: '10px', border: '1px solid #eee', padding: '10px' }}>
          <div>
            <label>SKU:</label>
            <input
              type="text"
              value={item.sku}
              onChange={(e) => updateItem(index, 'sku', e.target.value)}
              required
              style={{ width: '100%', padding: '8px' }}
            />
          </div>
          <div>
            <label>Quantity:</label>
            <input
              type="number"
              value={item.quantity}
              onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value))}
              required
              style={{ width: '100%', padding: '8px' }}
            />
          </div>
          <div>
            <label>Price:</label>
            <input
              type="number"
              step="0.01"
              value={item.price}
              onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value))}
              required
              style={{ width: '100%', padding: '8px' }}
            />
          </div>
        </div>
      ))}

      <button type="button" onClick={addItem} style={{ marginBottom: '10px' }}>
        Add Item
      </button>
      <br />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create Order'}
      </button>
    </form>
  );
}

export default OrderForm;

