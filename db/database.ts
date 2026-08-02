import * as SQLite from 'expo-sqlite';
import { Producto } from '../types';

const db = SQLite.openDatabaseSync('control-compras.db');

export function initDatabase() {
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
      total REAL DEFAULT 0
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

    -- Índice para búsqueda rápida por código de barras
    CREATE INDEX IF NOT EXISTS idx_producto_codigo ON productos(codigoBarras);

    -- Índice para búsqueda por nombre (autocompletado)
    CREATE INDEX IF NOT EXISTS idx_producto_nombre ON productos(nombre);
  `);
}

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


export default db;