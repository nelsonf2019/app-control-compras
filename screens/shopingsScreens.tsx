import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import BarcodeScanner from '../components/BarcodeScanner';
import {
  insertarProducto,
  crearCompra,
  insertarItemCompra,
  insertarPrecioHistorico,
  actualizarPrecioProducto,
} from '../db/database';
import { buscarProductoCascada, enviarACatalogo, actualizarPrecioEnCatalogo } from '../db/catalogoApi';
import { Producto } from '../types';


interface ItemCarrito {
  producto: Producto;
  cantidad: string;
  precioUnitario: string;
}

export default function ShoppingScreen() {
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [mostrarScanner, setMostrarScanner] = useState(false);
  const [supermercado, setSupermercado] = useState('');
const [metodoPago, setMetodoPago] = useState('');
  const [descuento, setDescuento] = useState('');

  // --- Estado del form manual (cuando el producto escaneado no existe) ---
  const [mostrarFormManual, setMostrarFormManual] = useState(false);
  const [codigoNuevo, setCodigoNuevo] = useState('');
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [marcaNueva, setMarcaNueva] = useState('');
  const [categoriaNueva, setCategoriaNueva] = useState('');
  const [unidadNueva, setUnidadNueva] = useState('');
  const [precioNuevo, setPrecioNuevo] = useState('');

  const agregarAlCarrito = (producto: Producto) => {
    // Si ya está en el carrito, no lo duplicamos, solo avisamos
    const yaExiste = carrito.some((item) => item.producto.id === producto.id);
    if (yaExiste) {
      Alert.alert('Ya está en la lista', `"${producto.nombre}" ya lo agregaste. Podés editar su cantidad abajo.`);
      return;
    }

    setCarrito((prev) => [
      ...prev,
      {
        producto,
        cantidad: '1',
        precioUnitario: producto.ultimoPrecio.toString(),
      },
    ]);
  };

  const handleCodigoEscaneado = async (codigo: string) => {
    setMostrarScanner(false);
    const producto = await buscarProductoCascada(codigo);

    if (producto) {
      agregarAlCarrito(producto);
    } else {
      // No existe en ningún lado: abrimos el form manual, precargando el código
      setCodigoNuevo(codigo);
      setMostrarFormManual(true);
    }
  };

  const handleGuardarProductoManual = () => {
    if (!nombreNuevo.trim()) {
      Alert.alert('Falta el nombre', 'Ingresá el nombre del producto');
      return;
    }

    const nuevoId = insertarProducto({
      codigoBarras: codigoNuevo.trim() || null,
      nombre: nombreNuevo.trim(),
      marca: marcaNueva.trim(),
      categoria: categoriaNueva.trim(),
      unidadMedida: unidadNueva.trim(),
      ultimoPrecio: parseFloat(precioNuevo) || 0,
      ultimaFechaPrecio: new Date().toISOString(),
      favorito: false,
      activo: true,
    });

    if (codigoNuevo.trim()) {
      enviarACatalogo({
        codigo_barras: codigoNuevo.trim(),
        nombre: nombreNuevo.trim(),
        marca: marcaNueva.trim(),
        categoria: categoriaNueva.trim(),
        unidad_medida: unidadNueva.trim(),
      });
    }

    const productoCreado: Producto = {
      id: nuevoId,
      codigoBarras: codigoNuevo.trim() || null,
      nombre: nombreNuevo.trim(),
      marca: marcaNueva.trim(),
      categoria: categoriaNueva.trim(),
      unidadMedida: unidadNueva.trim(),
      ultimoPrecio: parseFloat(precioNuevo) || 0,
      ultimaFechaPrecio: new Date().toISOString(),
      favorito: false,
      activo: true,
    };

    agregarAlCarrito(productoCreado);

    // Limpiar y cerrar el form manual
    setCodigoNuevo('');
    setNombreNuevo('');
    setMarcaNueva('');
    setCategoriaNueva('');
    setUnidadNueva('');
    setPrecioNuevo('');
    setMostrarFormManual(false);
  };

  const actualizarCantidad = (index: number, valor: string) => {
    setCarrito((prev) =>
      prev.map((item, i) => (i === index ? { ...item, cantidad: valor } : item))
    );
  };

  const actualizarPrecio = (index: number, valor: string) => {
    setCarrito((prev) =>
      prev.map((item, i) => (i === index ? { ...item, precioUnitario: valor } : item))
    );
  };

  const quitarDelCarrito = (index: number) => {
    setCarrito((prev) => prev.filter((_, i) => i !== index));
  };

  const calcularSubtotal = (item: ItemCarrito) => {
    const cant = parseFloat(item.cantidad) || 0;
    const precio = parseFloat(item.precioUnitario) || 0;
    return cant * precio;
  };

  const totalSinDescuento = carrito.reduce((acc, item) => acc + calcularSubtotal(item), 0);
  const porcentajeDescuento = parseFloat(descuento) || 0;
  const totalConDescuento = totalSinDescuento - (totalSinDescuento * porcentajeDescuento) / 100;

  const handleGuardarCompra = () => {
    if (carrito.length === 0) {
      Alert.alert('Carrito vacío', 'Agregá al menos un producto antes de guardar la compra');
      return;
    }

    const fecha = new Date().toISOString();
    const compraId = crearCompra(
      fecha,
      totalConDescuento,
      totalSinDescuento,
      porcentajeDescuento,
      supermercado,
      metodoPago
    );

    carrito.forEach((item) => {
      const cantidad = parseFloat(item.cantidad) || 0;
      const precio = parseFloat(item.precioUnitario) || 0;
      const subtotal = cantidad * precio;

      insertarItemCompra(compraId, item.producto.id, cantidad, precio, subtotal);
      insertarPrecioHistorico(item.producto.id, precio, fecha, compraId);

      // Si el precio cambió respecto al que tenía guardado, actualizamos producto local y catálogo
      if (precio !== item.producto.ultimoPrecio) {
        actualizarPrecioProducto(item.producto.id, precio, fecha);
        if (item.producto.codigoBarras) {
          actualizarPrecioEnCatalogo(item.producto.codigoBarras, precio);
        }
      }
    });

    Alert.alert('Compra guardada', `Total: $${totalConDescuento.toFixed(2)}`);
    setCarrito([]);
    setDescuento('');
    setSupermercado('');
    setMetodoPago('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BarcodeScanner
        visible={mostrarScanner}
        onScanned={handleCodigoEscaneado}
        onClose={() => setMostrarScanner(false)}
      />

      <Text style={styles.title}>Cargar Compra</Text>

      {!mostrarFormManual && (
        <TouchableOpacity
          style={[styles.boton, { backgroundColor: '#059669' }]}
          onPress={() => setMostrarScanner(true)}
        >
          <Text style={styles.botonTexto}>📷 Escanear producto</Text>
        </TouchableOpacity>
      )}

      {mostrarFormManual && (
        <View style={styles.formManual}>
          <Text style={styles.subtitulo}>Producto nuevo — cargalo una vez</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre"
            value={nombreNuevo}
            onChangeText={setNombreNuevo}
          />
          <TextInput
            style={styles.input}
            placeholder="Marca"
            value={marcaNueva}
            onChangeText={setMarcaNueva}
          />
          <TextInput
            style={styles.input}
            placeholder="Categoría"
            value={categoriaNueva}
            onChangeText={setCategoriaNueva}
          />
          <TextInput
            style={styles.input}
            placeholder="Unidad (kg, litro, unidad)"
            value={unidadNueva}
            onChangeText={setUnidadNueva}
          />
          <TextInput
            style={styles.input}
            placeholder="Precio"
            value={precioNuevo}
            onChangeText={setPrecioNuevo}
            keyboardType="decimal-pad"
          />
          <TouchableOpacity style={styles.boton} onPress={handleGuardarProductoManual}>
            <Text style={styles.botonTexto}>Agregar a la compra</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.boton, { backgroundColor: '#999' }]}
            onPress={() => setMostrarFormManual(false)}
          >
            <Text style={styles.botonTexto}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={carrito}
        keyExtractor={(item) => item.producto.id.toString()}
        style={styles.lista}
        renderItem={({ item, index }) => (
          <View style={styles.itemCarrito}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemNombre}>{item.producto.nombre}</Text>
              <TouchableOpacity onPress={() => quitarDelCarrito(index)}>
                <Text style={styles.quitar}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.filaInputs}>
              <View style={styles.inputPequeno}>
                <Text style={styles.label}>Cantidad</Text>
                <TextInput
                  style={styles.inputCantidad}
                  value={item.cantidad}
                  onChangeText={(v) => actualizarCantidad(index, v)}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.inputPequeno}>
                <Text style={styles.label}>Precio unit.</Text>
                <TextInput
                  style={styles.inputCantidad}
                  value={item.precioUnitario}
                  onChangeText={(v) => actualizarPrecio(index, v)}
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={styles.inputPequeno}>
                <Text style={styles.label}>Subtotal</Text>
                <Text style={styles.subtotal}>${calcularSubtotal(item).toFixed(2)}</Text>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.vacio}>Escaneá o cargá un producto para empezar</Text>
        }
      />

      {carrito.length > 0 && (
        <View style={styles.resumen}>
          <View style={styles.filaDescuento}>
            <TextInput
              style={styles.input}
              placeholder="Supermercado (ej: Coto, Día, Carrefour)"
              value={supermercado}
              onChangeText={setSupermercado}
          />
          <TextInput
              style={styles.input}
              placeholder="Método de pago (ej: Modo, Efectivo, Débito)"
              value={metodoPago}
              onChangeText={setMetodoPago}
          />
            <Text style={styles.label}>Descuento %</Text>
            <TextInput
              style={styles.inputDescuento}
              value={descuento}
              onChangeText={setDescuento}
              keyboardType="decimal-pad"
              placeholder="0"
            />
          </View>
          <Text style={styles.total}>Total: ${totalConDescuento.toFixed(2)}</Text>
          {porcentajeDescuento > 0 && (
            <Text style={styles.totalOriginal}>Sin descuento: ${totalSinDescuento.toFixed(2)}</Text>
          )}
          <TouchableOpacity style={styles.botonGuardar} onPress={handleGuardarCompra}>
            <Text style={styles.botonTexto}>Guardar Compra</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 16 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  subtitulo: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#444' },
  boton: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  botonTexto: { color: '#fff', fontWeight: 'bold' },
  formManual: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  lista: { flex: 1, marginTop: 8 },
  itemCarrito: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemNombre: { fontSize: 15, fontWeight: '600', flex: 1 },
  quitar: { fontSize: 16, color: '#e11d48', paddingHorizontal: 6 },
  filaInputs: { flexDirection: 'row', gap: 10 },
  inputPequeno: { flex: 1 },
  label: { fontSize: 11, color: '#666', marginBottom: 2 },
  inputCantidad: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 6,
    textAlign: 'center',
  },
  subtotal: { fontSize: 15, fontWeight: 'bold', color: '#059669', marginTop: 4, textAlign: 'center' },
  vacio: { textAlign: 'center', color: '#999', marginTop: 20 },
  resumen: {
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 10,
    paddingBottom: 10,
  },
  filaDescuento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  inputDescuento: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 6,
    width: 70,
    textAlign: 'center',
  },
  total: { fontSize: 20, fontWeight: 'bold', marginTop: 4 },
  totalOriginal: { fontSize: 13, color: '#999', textDecorationLine: 'line-through' },
  botonGuardar: {
    backgroundColor: '#059669',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 10,
  },
});