import { supabase } from './supabaseClient';

export interface ProductoCatalogo {
  codigo_barras: string;
  nombre: string;
  marca?: string;
  categoria?: string;
  unidad_medida?: string;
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