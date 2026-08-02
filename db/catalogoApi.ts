import { supabase } from './supabaseClient';
import { buscarProductoPorCodigo, insertarProducto } from './database';
import { Producto } from '../types';

export interface ProductoCatalogo {
  codigo_barras: string;
  nombre: string;
  marca?: string;
  categoria?: string;
  unidad_medida?: string;
}

// Busca local -> si no está, busca en Supabase -> si lo encuentra, lo guarda local
export async function buscarProductoCascada(codigoBarras: string): Promise<Producto | null> {
  // 1. Local primero (rápido, offline)
  const local = buscarProductoPorCodigo(codigoBarras);
  if (local) return local;

  // 2. Si no está local, buscar en Supabase
  const remoto = await buscarEnCatalogo(codigoBarras);
  if (remoto) {
    // Lo guardamos en local automáticamente para la próxima vez
    const nuevoId = insertarProducto({
      codigoBarras: remoto.codigo_barras,
      nombre: remoto.nombre,
      marca: remoto.marca || '',
      categoria: remoto.categoria || '',
      unidadMedida: remoto.unidad_medida || '',
      ultimoPrecio: 0, // no viene precio del catálogo compartido
      ultimaFechaPrecio: null,
      favorito: false,
      activo: true,
    });
    return buscarProductoPorCodigo(codigoBarras);
  }

  // 3. No está en ningún lado
  return null;
}
export async function buscarEnCatalogo(codigoBarras: string) {
  const { data, error } = await supabase
    .from('productos_catalogo')
    .select('*')
    .eq('codigo_barras', codigoBarras)
    .maybeSingle();

  if (error) {
    console.error('Error buscando en catálogo:', error.message);
    return null;
  }
  return data;
}

export async function enviarACatalogo(producto: ProductoCatalogo) {
  const { error } = await supabase
    .from('productos_catalogo')
    .insert(producto);

  if (error) {
    console.log('No se pudo enviar al catálogo:', error.message);
  }
}
export async function actualizarPrecioEnCatalogo(codigoBarras: string, precio: number) {
  const { error } = await supabase
    .from('productos_catalogo')
    .update({
      precio_referencia: precio,
      fecha_precio_referencia: new Date().toISOString(),
    })
    .eq('codigo_barras', codigoBarras);

  if (error) {
    console.log('No se pudo actualizar precio en catálogo:', error.message);
  }
}

export async function obtenerCatalogoCompleto() {
  const { data, error } = await supabase
    .from('productos_catalogo')
    .select('*');

  if (error) {
    console.error('Error al obtener catálogo completo:', error.message);
    return [];
  }
  return data || [];
}