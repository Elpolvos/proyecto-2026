-- Base de datos: bdlaplazuela adaptada a PostgreSQL

-- Roles
CREATE TABLE roles (
  id_rol SERIAL PRIMARY KEY,
  nombre_rol VARCHAR(50) UNIQUE NOT NULL
);

INSERT INTO roles (id_rol, nombre_rol) VALUES
(1, 'comprador'),
(2, 'repartidor'),
(3, 'administrador'),
(4, 'superadmin');

-- Administradores
CREATE TABLE administradores (
  id_admin SERIAL PRIMARY KEY,
  rol_id INT REFERENCES roles(id_rol),
  nombre_admin VARCHAR(100) NOT NULL,
  ci_admin VARCHAR(12) NOT NULL,
  email_admin VARCHAR(50) UNIQUE,
  password_admin VARCHAR(255) NOT NULL -- Aumentado para soportar hashes
);

INSERT INTO administradores (rol_id, nombre_admin, ci_admin, email_admin, password_admin) VALUES
(3, 'admin', '1234567890', 'admin@gmail.com', '21232f297a57a5a743894a0e4a801fc3'),
(4, 'superadmin', '31800360', 'superadmin@gmail.com', '21232f297a57a5a743894a0e4a801fc3');

-- Categorias
CREATE TABLE categorias (
  id_cat SERIAL PRIMARY KEY,
  nombre_cat VARCHAR(100) UNIQUE NOT NULL
);

INSERT INTO categorias (nombre_cat) VALUES
('Chocolates');

-- Clientes
CREATE TABLE clientes (
  id_clien SERIAL PRIMARY KEY,
  rol_clien INT REFERENCES roles(id_rol) DEFAULT 1,
  nombre_clien VARCHAR(100) NOT NULL,
  ci_clien VARCHAR(12) NOT NULL,
  email_clien VARCHAR(50) UNIQUE,
  password_clien VARCHAR(255) NOT NULL,
  telefono_clien VARCHAR(20) NOT NULL,
  direccion_clien VARCHAR(60)
);

INSERT INTO clientes (rol_clien, nombre_clien, ci_clien, email_clien, password_clien, telefono_clien, direccion_clien) VALUES
(1, 'alma marcela', '696969', 'laperraquechilla@gmail.com', '21232f297a57a5a743894a0e4a801fc3', '040131313', 'Lomas Turbas');

-- Usuarios (Repartidores)
CREATE TABLE usuarios (
  id_usu SERIAL PRIMARY KEY,
  rol_id INT REFERENCES roles(id_rol) DEFAULT 2,
  nombre_usu VARCHAR(100) NOT NULL,
  ci_usu VARCHAR(12) NOT NULL,
  email_usu VARCHAR(50) UNIQUE,
  telefono_usu VARCHAR(20) NOT NULL,
  password_usu VARCHAR(255) NOT NULL
);

INSERT INTO usuarios (rol_id, nombre_usu, ci_usu, email_usu, telefono_usu, password_usu) VALUES
(2, 'angel', '12345', 'rider@gmail.com', '123454321', '21232f297a57a5a743894a0e4a801fc3');

-- Productos
CREATE TABLE productos (
  id_prod SERIAL PRIMARY KEY,
  categoria_id INT REFERENCES categorias(id_cat),
  nombre_prod VARCHAR(150) NOT NULL,
  precio_prod DECIMAL(10,2),
  stock_prod INT DEFAULT 0,
  disponible_prod BOOLEAN DEFAULT TRUE
);

INSERT INTO productos (categoria_id, nombre_prod, precio_prod, stock_prod, disponible_prod) VALUES
(1, 'Chocolate Bianchi', 32.00, 10, TRUE);

-- Pedidos
CREATE TABLE pedidos (
  id_ped SERIAL PRIMARY KEY,
  cliente_id INT REFERENCES clientes(id_clien),
  repartidor_id INT REFERENCES usuarios(id_usu), -- Agregado para el sistema de delivery
  fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  estado_ped VARCHAR(50) DEFAULT 'pendiente',
  total_ped DECIMAL(10,2),
  direccion_envio TEXT
);

INSERT INTO pedidos (cliente_id, estado_ped, total_ped, direccion_envio) VALUES
(1, 'pendiente', 30.00, 'Lomas Turbas');

-- Detalle de Pedidos
CREATE TABLE detalle_pedidos (
  id_detail SERIAL PRIMARY KEY,
  pedido_id INT REFERENCES pedidos(id_ped),
  producto_id INT REFERENCES productos(id_prod),
  cantidad_detail INT NOT NULL,
  precio_unitario DECIMAL(10,2)
);

INSERT INTO detalle_pedidos (pedido_id, producto_id, cantidad_detail, precio_unitario) VALUES
(1, 1, 21, 31.00);
