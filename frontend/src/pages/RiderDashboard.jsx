import React, { useState, useEffect } from 'react';
import { Package, Truck } from 'lucide-react';

function RiderDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const fetchOrders = async () => {
    try {
      const response = await fetch('/api/orders/pending', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (err) {
      console.error('Error fetching orders', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const reserveOrder = async (orderId) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/reserve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.ok) {
        setMessage('Pedido apartado con éxito');
        fetchOrders();
      } else {
        const data = await response.json();
        setMessage(data.message);
      }
    } catch (err) {
      setMessage('Error al apartar el pedido');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  if (loading) return <div className="text-center mt-10">Cargando pedidos...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Truck className="text-blue-600" /> Pedidos Pendientes
      </h2>

      {message && <div className="bg-green-100 text-green-700 p-3 rounded mb-4">{message}</div>}

      {orders.length === 0 ? (
        <p className="text-gray-600 bg-white p-6 rounded-lg shadow text-center">No hay pedidos pendientes en este momento.</p>
      ) : (
        <div className="grid gap-4">
          {orders.map(order => (
            <div key={order.id_ped} className="bg-white p-6 rounded-lg shadow-md flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2 font-bold text-lg mb-1">
                  <Package className="text-gray-500" size={20} /> Pedido #{order.id_ped}
                </div>
                <p className="text-gray-600"><span className="font-semibold">Destino:</span> {order.direccion_envio}</p>
                <p className="text-gray-600"><span className="font-semibold">Total:</span> ${order.total_ped}</p>
              </div>
              <button
                onClick={() => reserveOrder(order.id_ped)}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-bold transition shadow"
              >
                Apartar Pedido
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RiderDashboard;
