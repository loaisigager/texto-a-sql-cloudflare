-- Tablas de negocio (sin tablas de Laravel)
-- Tablas relevantes para el sistema de ventas

CREATE TABLE IF NOT EXISTS "categorias" (
    "id" integer primary key autoincrement not null,
    "nombre" varchar not null,
    "created_at" datetime,
    "updated_at" datetime
);

CREATE TABLE IF NOT EXISTS "products" (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    producto_id INTEGER NOT NULL UNIQUE,
    nombre varchar NOT NULL,
    descripcion text,
    precio_por_libraventa numeric,
    tipo varchar CHECK (tipo IN ('paquete', 'libra', 'unidades')) NOT NULL,
    categoria_id integer NOT NULL,
    tipo_producto TEXT NOT NULL DEFAULT '0',
    created_at datetime,
    updated_at datetime,
    FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "customers" (
    "id" integer primary key autoincrement not null,
    "nombre" varchar not null,
    "direccion" varchar,
    "telefono" varchar,
    "created_at" datetime,
    "updated_at" datetime
);

CREATE TABLE IF NOT EXISTS "ventas" (
    "id" integer primary key autoincrement not null,
    "fecha" date not null,
    "total" numeric not null,
    "created_at" datetime,
    "updated_at" datetime,
    "customer_id" integer,
    "payment_method" varchar check ("payment_method" in ('efectivo', 'credito')) not null default 'efectivo',
    "subtotal" numeric not null default '0',
    "tax_iva" numeric not null default '0',
    "tax_luxury" numeric not null default '0',
    "tax_municipality" numeric not null default '0',
    "tax_total" numeric not null default '0',
    "total_with_tax" numeric not null default '0',
    foreign key("customer_id") references "customers"("id") on delete set null
);

CREATE TABLE IF NOT EXISTS "inventories" (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
    producto_id integer NOT NULL,
    categoria_id INTEGER REFERENCES categorias (id) ON DELETE CASCADE ON UPDATE CASCADE,
    proveedores varchar,
    factura_compra varchar NOT NULL,
    fecha_compra date NOT NULL,
    costo_compra numeric NOT NULL,
    cantidad_libras numeric,
    cantidad_paquetes NUMERIC,
    cantidad_unidades NUMERIC DEFAULT (0),
    peso_por_paquete numeric,
    precio_por_paquete numeric,
    precio_por_libra numeric,
    existencia NUMERIC,
    created_at datetime,
    updated_at datetime,
    FOREIGN KEY (producto_id) REFERENCES products (producto_id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "detalle_venta" (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    venta_id INTEGER NOT NULL,
    producto_id INTEGER NOT NULL,
    cantidad NUMERIC NOT NULL,
    precio_unitario NUMERIC NOT NULL,
    pago TEXT CHECK (pago IN ('contado', 'electronico', 'credito')),
    created_at DATETIME,
    updated_at DATETIME,
    descuento NUMERIC DEFAULT ('0'),
    motivo_descuento VARCHAR DEFAULT ('ninguno'),
    inventory_id INTEGER,
    FOREIGN KEY (producto_id) REFERENCES products (producto_id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (venta_id) REFERENCES ventas (id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventories (id) ON DELETE SET NULL
);