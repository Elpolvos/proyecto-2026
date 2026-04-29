const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_laplazuela';

// Middleware to verify JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token == null) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/register', async (req, res) => {
  const { nombre, email, password, ci, rol_id = 1 } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO usuarios (nombre_usu, email_usu, password_usu, ci_usu, rol_id) VALUES ($1, $2, $3, $4, $5) RETURNING id_usu',
      [nombre, email, hashedPassword, ci, rol_id]
    );
    res.status(201).json({ id: result.rows[0].id_usu });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query('SELECT u.*, r.nombre_rol FROM usuarios u JOIN roles r ON u.rol_id = r.id_rol WHERE email_usu = $1', [email]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'Usuario no encontrado' });

    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password_usu);
    if (!validPassword) return res.status(400).json({ error: 'Contraseña incorrecta' });

    const token = jwt.sign({ id: user.id_usu, role: user.nombre_rol }, JWT_SECRET);
    res.json({ token, user: { id: user.id_usu, nombre: user.nombre_usu, email: user.email_usu, role: user.nombre_rol, ci: user.ci_usu } });
  } catch (error) {
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// Profile Routes
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT id_usu, nombre_usu, email_usu, telefono_usu, direccion_usu, ci_usu FROM usuarios WHERE id_usu = $1', [req.user.id]);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
});

app.put('/api/profile', authenticateToken, async (req, res) => {
  const { nombre, email, telefono, direccion } = req.body;
  try {
    await pool.query(
      'UPDATE usuarios SET nombre_usu = $1, email_usu = $2, telefono_usu = $3, direccion_usu = $4 WHERE id_usu = $5',
      [nombre, email, telefono, direccion, req.user.id]
    );
    res.json({ message: 'Perfil actualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar perfil' });
  }
});

// Product Routes
app.get('/api/products', async (req, res) => {
  const { search, category } = req.query;
  let query = 'SELECT p.*, c.nombre_cat FROM productos p JOIN categorias c ON p.categoria_id = c.id_cat WHERE disponible_prod = true';
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    query += ` AND p.nombre_prod ILIKE $${params.length}`;
  }
  if (category) {
    params.push(category);
    query += ` AND c.nombre_cat = $${params.length}`;
  }

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categorias');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
});

// Cart Routes
app.get('/api/cart', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT c.id_car, c.cantidad_car, p.* FROM carrito c JOIN productos p ON c.producto_id = p.id_prod WHERE c.usuario_id = $1',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener carrito' });
  }
});

app.post('/api/cart', authenticateToken, async (req, res) => {
  const { producto_id, cantidad } = req.body;
  try {
    await pool.query(
      'INSERT INTO carrito (usuario_id, producto_id, cantidad_car) VALUES ($1, $2, $3) ON CONFLICT (usuario_id, producto_id) DO UPDATE SET cantidad_car = carrito.cantidad_car + $3',
      [req.user.id, producto_id, cantidad]
    );
    res.json({ message: 'Producto añadido al carrito' });
  } catch (error) {
    res.status(500).json({ error: 'Error al añadir al carrito' });
  }
});

app.delete('/api/cart', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM carrito WHERE usuario_id = $1', [req.user.id]);
    res.json({ message: 'Carrito vaciado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al vaciar carrito' });
  }
});

// Order Routes
app.post('/api/orders', authenticateToken, async (req, res) => {
  const { direccion_envio } = req.body;
  try {
    const cartItems = await pool.query(
      'SELECT c.producto_id, c.cantidad_car, p.precio_prod FROM carrito c JOIN productos p ON c.producto_id = p.id_prod WHERE c.usuario_id = $1',
      [req.user.id]
    );

    if (cartItems.rows.length === 0) return res.status(400).json({ error: 'El carrito está vacío' });

    const total = cartItems.rows.reduce((sum, item) => sum + (item.precio_prod * item.cantidad_car), 0);

    const orderResult = await pool.query(
      'INSERT INTO pedidos (cliente_id, total_ped, direccion_envio) VALUES ($1, $2, $3) RETURNING id_ped',
      [req.user.id, total, direccion_envio]
    );

    const orderId = orderResult.rows[0].id_ped;

    for (const item of cartItems.rows) {
      await pool.query(
        'INSERT INTO detalle_pedidos (pedido_id, producto_id, cantidad_detail, precio_unitario) VALUES ($1, $2, $3, $4)',
        [orderId, item.producto_id, item.cantidad_car, item.precio_prod]
      );
    }

    await pool.query('DELETE FROM carrito WHERE usuario_id = $1', [req.user.id]);

    res.status(201).json({ id_ped: orderId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al realizar pedido' });
  }
});

// Delivery Routes
app.get('/api/delivery/pending', authenticateToken, async (req, res) => {
  if (req.user.role !== 'repartidor' && req.user.role !== 'administrador') return res.sendStatus(403);
  try {
    const result = await pool.query('SELECT * FROM pedidos WHERE estado_ped IN (\'pendiente\', \'enviado\')');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener pedidos pendientes' });
  }
});

app.put('/api/delivery/status', authenticateToken, async (req, res) => {
  const { orderId, status, ci } = req.body;
  if (req.user.role !== 'repartidor') return res.sendStatus(403);

  try {
    const userResult = await pool.query('SELECT ci_usu FROM usuarios WHERE id_usu = $1', [req.user.id]);
    if (userResult.rows[0].ci_usu !== ci) return res.status(400).json({ error: 'Cédula incorrecta' });

    await pool.query('UPDATE pedidos SET estado_ped = $1, repartidor_id = $2 WHERE id_ped = $3', [status, req.user.id, orderId]);
    res.json({ message: 'Estado actualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar estado' });
  }
});

// Admin Routes (Simplified)
app.get('/api/admin/users', authenticateToken, async (req, res) => {
  if (req.user.role !== 'administrador') return res.sendStatus(403);
  try {
    const result = await pool.query('SELECT u.*, r.nombre_rol FROM usuarios u JOIN roles r ON u.rol_id = r.id_rol');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

// Product management for Admin
app.post('/api/admin/products', authenticateToken, async (req, res) => {
  if (req.user.role !== 'administrador') return res.sendStatus(403);
  const { nombre, categoria_id, precio, stock, descripcion } = req.body;
  try {
    await pool.query(
      'INSERT INTO productos (nombre_prod, categoria_id, precio_prod, stock_prod, descripcion_prod) VALUES ($1, $2, $3, $4, $5)',
      [nombre, categoria_id, precio, stock, descripcion]
    );
    res.status(201).json({ message: 'Producto creado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

app.put('/api/admin/products/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'administrador') return res.sendStatus(403);
    const { id } = req.params;
    const { nombre, categoria_id, precio, stock, descripcion } = req.body;
    try {
      await pool.query(
        'UPDATE productos SET nombre_prod = $1, categoria_id = $2, precio_prod = $3, stock_prod = $4, descripcion_prod = $5 WHERE id_prod = $6',
        [nombre, categoria_id, precio, stock, descripcion, id]
      );
      res.json({ message: 'Producto actualizado' });
    } catch (error) {
      res.status(500).json({ error: 'Error al actualizar producto' });
    }
});

app.delete('/api/admin/products/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'administrador') return res.sendStatus(403);
    const { id } = req.params;
    try {
      await pool.query('DELETE FROM productos WHERE id_prod = $1', [id]);
      res.json({ message: 'Producto eliminado' });
    } catch (error) {
      res.status(500).json({ error: 'Error al eliminar producto' });
    }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
