const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

const pool = {
  query: async (text, params) => {
    console.log('Mock Query:', text, params);
    if (text.includes('FROM clientes')) {
      return { rows: [{ id_clien: 1, nombre_clien: 'alma marcela', email_clien: 'laperraquechilla@gmail.com', password_clien: '21232f297a57a5a743894a0e4a801fc3', rol_clien: 1 }] };
    }
    if (text.includes('FROM usuarios')) {
      return { rows: [{ id_usu: 1, nombre_usu: 'angel', email_usu: 'rider@gmail.com', password_usu: '21232f297a57a5a743894a0e4a801fc3', rol_id: 2 }] };
    }
    if (text.includes("FROM pedidos WHERE estado_ped = 'pendiente'")) {
      return { rows: [{ id_ped: 1, cliente_id: 1, estado_ped: 'pendiente', total_ped: 30.00, direccion_envio: 'Lomas Turbas', fecha_pedido: new Date() }] };
    }
    if (text.includes("UPDATE pedidos")) {
      return { rows: [{ id_ped: params[1], cliente_id: 1, estado_ped: 'en camino', total_ped: 30.00, direccion_envio: 'Lomas Turbas', fecha_pedido: new Date() }] };
    }
    if (text.includes("FROM pedidos WHERE cliente_id = $1")) {
      return { rows: [{ id_ped: 1, cliente_id: 1, estado_ped: 'en camino', total_ped: 30.00, direccion_envio: 'Lomas Turbas', fecha_pedido: new Date() }] };
    }
    return { rows: [] };
  }
};

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Login endpoint
app.post('/api/login', async (req, res) => {
  const { email, password, role } = req.body;
  let query = '';
  let userField = '';

  if (role === 'cliente') {
    query = 'SELECT * FROM clientes WHERE email_clien = $1';
    userField = 'clien';
  } else if (role === 'repartidor') {
    query = 'SELECT * FROM usuarios WHERE email_usu = $1 AND rol_id = 2';
    userField = 'usu';
  } else {
    return res.status(400).json({ message: 'Invalid role' });
  }

  try {
    const { rows } = await pool.query(query, [email]);
    const user = rows[0];

    // Note: In a real app, use bcrypt to compare hashes.
    // For this prototype, we'll check against the provided hash in the SQL.
    if (user && (user[`password_${userField}`] === password)) {
      const token = jwt.sign(
        { id: user[`id_${userField}`], email: user[`email_${userField}`], role },
        JWT_SECRET
      );
      res.json({ token, user: { id: user[`id_${userField}`], nombre: user[`nombre_${userField}`], role } });
    } else {
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get pending orders (for repartidores)
app.get('/api/orders/pending', authenticateToken, async (req, res) => {
  if (req.user.role !== 'repartidor') return res.sendStatus(403);

  try {
    const { rows } = await pool.query("SELECT * FROM pedidos WHERE estado_ped = 'pendiente'");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Reserve (apartar) an order
app.post('/api/orders/:id/reserve', authenticateToken, async (req, res) => {
  if (req.user.role !== 'repartidor') return res.sendStatus(403);
  const { id } = req.params;

  try {
    const { rows } = await pool.query(
      "UPDATE pedidos SET repartidor_id = $1, estado_ped = 'en camino' WHERE id_ped = $2 AND estado_ped = 'pendiente' RETURNING *",
      [req.user.id, id]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: 'Order already taken or not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get orders by client
app.get('/api/orders/client', authenticateToken, async (req, res) => {
  if (req.user.role !== 'cliente') return res.sendStatus(403);

  try {
    const { rows } = await pool.query("SELECT * FROM pedidos WHERE cliente_id = $1", [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
