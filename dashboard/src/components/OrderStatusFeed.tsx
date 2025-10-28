import { useState, useEffect } from 'react';

function OrderStatusFeed() {
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch('TODO_API_URL/read/orders');
        const data = await response.json();
        setOrders(Array.isArray(data) ? data : [data]);
      } catch (error) {
        console.error('Error fetching orders:', error);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
      {orders.length === 0 ? (
        <p>No orders yet</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {orders.map((order) => (
            <li key={order.orderId} style={{ borderBottom: '1px solid #eee', padding: '10px' }}>
              <strong>{order.orderId}</strong> - Status: {order.status || 'PENDING'}
              <br />
              <small>{new Date(order.createdAt || Date.now()).toLocaleString()}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default OrderStatusFeed;

