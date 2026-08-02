import * as SQLite from 'expo-sqlite';
import { Producto } from '../types';

const db = SQLite.openDatabaseSync('control-compras.db');

export function initDatabase() {
  // TEMPORAL: borra la tabla vieja de compras para que se recree con las columnas nuevas.
  // Sacar esta línea después de correr la app una vez.
      db.execSync(`
      DROP TABLE IF EXISTS precios_historicos;
      DROP TABLE IF EXISTS items_compra;
      DROP TABLE IF EXISTS compras;
  `);

  db.execSync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS productos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigoBarras TEXT UNIQUE,
      nombre TEXT NOT NULL,
      marca TEXT,
      categoria TEXT,
      unidadMedida TEXT,
      ultimoPrecio REAL DEFAULT 0,
      ultimaFechaPrecio TEXT,
      favorito INTEGER DEFAULT 0,
      activo INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS compras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      total REAL DEFAULT 0,
      totalSinDescuento REAL DEFAULT 0,
      descuentoPorcentaje REAL DEFAULT 0,
      supermercado TEXT,
      metodoPago TEXT
    );

    CREATE TABLE IF NOT EXISTS items_compra (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      compraId INTEGER NOT NULL,
      productoId INTEGER NOT NULL,
      cantidad REAL NOT NULL,
      precioUnitario REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (compraId) REFERENCES compras(id),
      FOREIGN KEY (productoId) REFERENCES productos(id)
    );

    CREATE TABLE IF NOT EXISTS precios_historicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productoId INTEGER NOT NULL,
      precio REAL NOT NULL,
      fecha TEXT NOT NULL,
      compraId INTEGER NOT NULL,
      FOREIGN KEY (productoId) REFERENCES productos(id),
      FOREIGN KEY (compraId) REFERENCES compras(id)
    );

    CREATE INDEX IF NOT EXISTS idx_producto_codigo ON productos(codigoBarras);
    CREATE INDEX IF NOT EXISTS idx_producto_nombre ON productos(nombre);
  `);
}

// ---------- PRODUCTOS ----------

export function insertarProducto(producto: Omit<Producto, 'id'>): number {
  const result = db.runSync(
    `INSERT INTO productos (codigoBarras, nombre, marca, categoria, unidadMedida, ultimoPrecio, ultimaFechaPrecio, favorito, activo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      producto.codigoBarras,
      producto.nombre,
      producto.marca,
      producto.categoria,
      producto.unidadMedida,
      producto.ultimoPrecio,
      producto.ultimaFechaPrecio,
      producto.favorito ? 1 : 0,
      producto.activo ? 1 : 0,
    ]
  );
  return result.lastInsertRowId;
}

export function actualizarProducto(id: number, producto: Omit<Producto, 'id'>) {
  db.runSync(
    `UPDATE productos
     SET codigoBarras = ?, nombre = ?, marca = ?, categoria = ?, unidadMedida = ?, ultimoPrecio = ?, ultimaFechaPrecio = ?, favorito = ?, activo = ?
     WHERE id = ?`,
    [
      producto.codigoBarras,
      producto.nombre,
      producto.marca,
      producto.categoria,
      producto.unidadMedida,
      producto.ultimoPrecio,
      producto.ultimaFechaPrecio,
      producto.favorito ? 1 : 0,
      producto.activo ? 1 : 0,
      id,
    ]
  );
}

export function actualizarPrecioProducto(id: number, nuevoPrecio: number, fecha: string) {
  db.runSync(
    `UPDATE productos SET ultimoPrecio = ?, ultimaFechaPrecio = ? WHERE id = ?`,
    [nuevoPrecio, fecha, id]
  );
}

export function obtenerProductos(): Producto[] {
  const rows = db.getAllSync<any>(
    `SELECT * FROM productos WHERE activo = 1 ORDER BY nombre ASC`
  );
  return rows.map((r) => ({
    ...r,
    favorito: !!r.favorito,
    activo: !!r.activo,
  }));
}

export function buscarProductoPorCodigo(codigo: string): Producto | null {
  const row = db.getFirstSync<any>(
    `SELECT * FROM productos WHERE codigoBarras = ?`,
    [codigo]
  );
  if (!row) return null;
  return { ...row, favorito: !!row.favorito, activo: !!row.activo };
}

// ---------- COMPRAS ----------

export interface CompraConItems {
  id: number;
  fecha: string;
  total: number;
  totalSinDescuento: number;
  descuentoPorcentaje: number;
  supermercado: string;
  metodoPago: string;
}

export function crearCompra(
  fecha: string,
  total: number,
  totalSinDescuento: number,
  descuentoPorcentaje: number,
  supermercado: string,
  metodoPago: string
): number {
  const result = db.runSync(
    `INSERT INTO compras (fecha, total, totalSinDescuento, descuentoPorcentaje, supermercado, metodoPago)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [fecha, total, totalSinDescuento, descuentoPorcentaje, supermercado, metodoPago]
  );
  return result.lastInsertRowId;
}

export function obtenerCompras(): CompraConItems[] {
  return db.getAllSync<CompraConItems>(
    `SELECT * FROM compras ORDER BY fecha DESC`
  );
}

export function obtenerItemsDeCompra(compraId: number) {
  return db.getAllSync<any>(
    `SELECT items_compra.*, productos.nombre, productos.marca
     FROM items_compra
     JOIN productos ON productos.id = items_compra.productoId
     WHERE compraId = ?`,
    [compraId]
  );
}

export function insertarItemCompra(
  compraId: number,
  productoId: number,
  cantidad: number,
  precioUnitario: number,
  subtotal: number
) {
  db.runSync(
    `INSERT INTO items_compra (compraId, productoId, cantidad, precioUnitario, subtotal)
     VALUES (?, ?, ?, ?, ?)`,
    [compraId, productoId, cantidad, precioUnitario, subtotal]
  );
}

// ---------- PRECIOS HISTÓRICOS ----------

export function insertarPrecioHistorico(
  productoId: number,
  precio: number,
  fecha: string,
  compraId: number
) {
  db.runSync(
    `INSERT INTO precios_historicos (productoId, precio, fecha, compraId)
     VALUES (?, ?, ?, ?)`,
    [productoId, precio, fecha, compraId]
  );
}
export function obtenerProductoPorId(id: number): Producto | null {
  const row = db.getFirstSync<any>(`SELECT * FROM productos WHERE id = ?`, [id]);
  if (!row) return null;
  return { ...row, favorito: !!row.favorito, activo: !!row.activo };
}

export function sincronizarCatalogoLocal(productosRemotos: any[]) {
  if (!productosRemotos || !Array.isArray(productosRemotos)) return;

  for (const remoto of productosRemotos) {
    if (!remoto.codigo_barras) continue;

    // Buscar si existe localmente
    const existe = buscarProductoPorCodigo(remoto.codigo_barras);
    if (!existe) {
      insertarProducto({
        codigoBarras: remoto.codigo_barras,
        nombre: remoto.nombre,
        marca: remoto.marca || '',
        categoria: remoto.categoria || '',
        unidadMedida: remoto.unidad_medida || '',
        ultimoPrecio: 0,
        ultimaFechaPrecio: null,
        favorito: false,
        activo: true,
      });
    }
  }
}

export default db;