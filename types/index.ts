export interface Producto {
  id: number;
  codigoBarras: string | null;
  nombre: string;
  marca: string;
  categoria: string;
  unidadMedida: string;
  ultimoPrecio: number;
  ultimaFechaPrecio: string | null;
  favorito: boolean;
  activo: boolean;
}

export interface Compra {
  id: number;
  fecha: string; // formato ISO: '2026-07-31'
  total: number;
}

export interface ItemCompra {
  id: number;
  compraId: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface PrecioHistorico {
  id: number;
  productoId: number;
  precio: number;
  fecha: string;
  compraId: number;
}

// Tipo útil para mostrar un producto dentro del form de carga de compra,
// combinando datos del producto con lo que se está cargando en ese momento
export interface ItemCompraForm {
  producto: Producto;
  cantidad: number;
  precioUnitario: number;
}