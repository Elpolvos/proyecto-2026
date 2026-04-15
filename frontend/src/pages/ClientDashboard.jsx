import React, { useState, useEffect } from 'react';
import { ShoppingBag, Clock } from 'lucide-react';

function ClientDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch('/api/orders/client', {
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

    fetchOrders();
  }, []);

  if (loading) return <div className="text-center mt-10">Cargando tus pedidos...</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <ShoppingBag className="text-blue-600" /> Mis Pedidos
      </h2>

      {orders.length === 0 ? (
        <p className="text-gray-600 bg-white p-6 rounded-lg shadow text-center">Aún no has realizado ningún pedido.</p>
      ) : (
        <div className="grid gap-4">
          {orders.map(order => (
            <div key={order.id_ped} className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-lg">Pedido #{order.id_ped}</span>
                <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                  order.estado_ped === 'pendiente' ? 'bg-yellow-100 text-yellow-700' :
                  order.estado_ped === 'en camino' ? 'bg-blue-100 text-blue-700' :
                  'bg-green-100 text-green-700'
                }`}>
                  {order.estado_ped}
                </span>
              </div>
              <div className="text-gray-600 space-y-1">
                <p><span className="font-semibold">Dirección:</span> {order.direccion_envio}</p>
                <p><span className="font-semibold">Total:</span> ${order.total_ped}</p>
                <p className="flex items-center gap-1 text-sm text-gray-400">
                  <Clock size={14} /> {new Date(order.fecha_pedido).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ClientDashboard;
