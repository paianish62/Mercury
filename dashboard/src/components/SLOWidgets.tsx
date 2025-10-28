function SLOWidgets() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
      <div style={{ border: '1px solid #ddd', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
        <h3>Availability</h3>
        <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#4CAF50' }}>99.9%</div>
        <p style={{ color: '#666' }}>Last 24h</p>
      </div>

      <div style={{ border: '1px solid #ddd', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
        <h3>Latency P95</h3>
        <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#2196F3' }}>120ms</div>
        <p style={{ color: '#666' }}>API Response</p>
      </div>

      <div style={{ border: '1px solid #ddd', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
        <h3>Error Rate</h3>
        <div style={{ fontSize: '48px', fontWeight: 'bold', color: '#FF9800' }}>0.01%</div>
        <p style={{ color: '#666' }}>Last hour</p>
      </div>
    </div>
  );
}

export default SLOWidgets;

