-- Database schema for La Plazuela

-- Roles table
CREATE TABLE roles (
    id_rol SERIAL PRIMARY KEY,
    nombre_rol VARCHAR(50) UNIQUE NOT NULL
);

INSERT INTO roles (nombre_rol) VALUES ('comprador'), ('repartidor'), ('administrador');

-- Users table
CREATE TABLE usuarios (
    id_usu SERIAL PRIMARY KEY,
    rol_id INTEGER REFERENCES roles(id_rol),
    nombre_usu VARCHAR(100) NOT NULL,
    ci_usu VARCHAR(12) NOT NULL,
    email_usu VARCHAR(100) UNIQUE NOT NULL,
    telefono_usu VARCHAR(20),
    direccion_usu TEXT,
    password_usu VARCHAR(255) NOT NULL
);

-- Categories table
CREATE TABLE categorias (
    id_cat SERIAL PRIMARY KEY,
    nombre_cat VARCHAR(100) UNIQUE NOT NULL
);

-- Products table
CREATE TABLE productos (
    id_prod SERIAL PRIMARY KEY,
    categoria_id INTEGER REFERENCES categorias(id_cat) ON DELETE SET NULL,
    nombre_prod VARCHAR(150) NOT NULL,
    descripcion_prod TEXT,
    precio_prod DECIMAL(10, 2) NOT NULL,
    stock_prod INTEGER DEFAULT 0,
    disponible_prod BOOLEAN DEFAULT TRUE
);

-- Cart table
CREATE TABLE carrito (
    id_car SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id_usu) ON DELETE CASCADE,
    producto_id INTEGER REFERENCES productos(id_prod) ON DELETE CASCADE,
    cantidad_car INTEGER NOT NULL DEFAULT 1,
    UNIQUE(usuario_id, producto_id)
);

-- Orders table
CREATE TABLE pedidos (
    id_ped SERIAL PRIMARY KEY,
    cliente_id INTEGER REFERENCES usuarios(id_usu),
    repartidor_id INTEGER REFERENCES usuarios(id_usu),
    fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estado_ped VARCHAR(50) DEFAULT 'pendiente', -- pendiente, enviado, entregado
    total_ped DECIMAL(10, 2) NOT NULL,
    direccion_envio TEXT NOT NULL
);

-- Order details table
CREATE TABLE detalle_pedidos (
    id_detail SERIAL PRIMARY KEY,
    pedido_id INTEGER REFERENCES pedidos(id_ped) ON DELETE CASCADE,
    producto_id INTEGER REFERENCES productos(id_prod),
    cantidad_detail INTEGER NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL
);

-- Initial Data
INSERT INTO categorias (nombre_cat) VALUES ('Licores'), ('Cervezas'), ('Snacks'), ('Bebidas no alcohólicas');

-- Insert an admin (password: admin123) - hashed version should be used in app, but for init we can put something or hash it
-- Assuming we use bcrypt in the app, I will insert a pre-hashed one if I had the tool, but I can do it in the app.
-- For now, let's leave it to be created via the app or a script.
