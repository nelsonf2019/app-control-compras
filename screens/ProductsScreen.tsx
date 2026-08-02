import React, { useState, useCallback } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { insertarProducto, obtenerProductos, actualizarProducto } from '../db/database';
import { enviarACatalogo, buscarProductoCascada } from '../db/catalogoApi';
import BarcodeScanner from '../components/BarcodeScanner';

import { Producto } from '../types';

export default function ProductsScreen() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [mostrarScanner, setMostrarScanner] = useState(false);
  const [nombre, setNombre] = useState('');
  const [marca, setMarca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [unidadMedida, setUnidadMedida] = useState('');
  const [precio, setPrecio] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);

  const cargarProductos = () => {
    setProductos(obtenerProductos());
  };

  // Recarga la lista cada vez que volvés a esta pestaña
  useFocusEffect(
    useCallback(() => {
      cargarProductos();
    }, [])
  );
const handleEditar = (producto: Producto) => {
    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setMarca(producto.marca);
    setCategoria(producto.categoria);
    setUnidadMedida(producto.unidadMedida);
    setPrecio(producto.ultimoPrecio.toString());
    setCodigoBarras(producto.codigoBarras || '');
  };

  const handleCancelarEdicion = () => {
    setEditandoId(null);
    setNombre('');
    setMarca('');
    setCategoria('');
    setUnidadMedida('');
    setPrecio('');
    setCodigoBarras('');
  };
  const handleGuardar = () => {
    if (!nombre.trim()) {
      Alert.alert('Falta el nombre', 'Ingresá el nombre del producto');
      return;
    }

    const datosProducto = {
      codigoBarras: codigoBarras.trim() || null,
      nombre: nombre.trim(),
      marca: marca.trim(),
      categoria: categoria.trim(),
      unidadMedida: unidadMedida.trim(),
      ultimoPrecio: parseFloat(precio) || 0,
      ultimaFechaPrecio: new Date().toISOString(),
      favorito: false,
      activo: true,
    };

    if (editandoId !== null) {
      actualizarProducto(editandoId, datosProducto);
    } else {
      insertarProducto(datosProducto);
    }

    // Enviar/actualizar en el catálogo compartido, si tiene código de barras
    if (codigoBarras.trim()) {
      enviarACatalogo({
        codigo_barras: codigoBarras.trim(),
        nombre: nombre.trim(),
        marca: marca.trim(),
        categoria: categoria.trim(),
        unidad_medida: unidadMedida.trim(),
      });
    }

    // Limpiar el formulario y salir del modo edición
    setNombre('');
    setMarca('');
    setCategoria('');
    setUnidadMedida('');
    setPrecio('');
    setCodigoBarras('');
    setEditandoId(null);

    cargarProductos();
  };
  const handleCodigoEscaneado = async (codigo: string) => {
    setMostrarScanner(false);
    const producto = await buscarProductoCascada(codigo);

    if (producto) {
      Alert.alert(
        'Producto ya existe',
        `"${producto.nombre}" ya está en tu catálogo.`
      );
      cargarProductos();
    } else {
      setCodigoBarras(codigo);
      Alert.alert('Producto nuevo', 'No lo encontramos. Completá los datos para cargarlo.');
    }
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
      <Text style={styles.title}>
        {editandoId !== null ? 'Editar Producto' : 'Productos'}
      </Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Nombre (ej: Azúcar Ledesma 1kg)"
          value={nombre}
          onChangeText={setNombre}
        />
        <TextInput
          style={styles.input}
          placeholder="Marca"
          value={marca}
          onChangeText={setMarca}
        />
        <TextInput
          style={styles.input}
          placeholder="Categoría (ej: Almacén)"
          value={categoria}
          onChangeText={setCategoria}
        />
        <TextInput
          style={styles.input}
          placeholder="Unidad (kg, litro, unidad)"
          value={unidadMedida}
          onChangeText={setUnidadMedida}
        />
        <TextInput
          style={styles.input}
          placeholder="Precio"
          value={precio}
          onChangeText={setPrecio}
          keyboardType="decimal-pad"
        />
        <TextInput
          style={styles.input}
          placeholder="Código de barras (opcional por ahora)"
          value={codigoBarras}
          onChangeText={setCodigoBarras}
          keyboardType="numeric"
        />
        <TouchableOpacity
          style={[styles.boton, { backgroundColor: '#059669', marginBottom: 8 }]}
          onPress={() => setMostrarScanner(true)}
        >
          <Text style={styles.botonTexto}>📷 Escanear código de barras</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.boton} onPress={handleGuardar}>
          <Text style={styles.botonTexto}>
            {editandoId !== null ? 'Actualizar Producto' : 'Guardar Producto'}
          </Text>
        </TouchableOpacity>
        {editandoId !== null && (
          <TouchableOpacity
            style={[styles.boton, { backgroundColor: '#999', marginTop: 6 }]}
            onPress={handleCancelarEdicion}
          >
            <Text style={styles.botonTexto}>Cancelar edición</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={productos}
        keyExtractor={(item) => item.id.toString()}
        style={styles.lista}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.itemProducto} onPress={() => handleEditar(item)}>
            <Text style={styles.itemNombre}>{item.nombre}</Text>
            <Text style={styles.itemDetalle}>
              {item.marca} · {item.categoria} · ${item.ultimoPrecio}
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.vacio}>Todavía no cargaste productos</Text>
        }
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 16 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 12 },
  form: { marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  boton: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  botonTexto: { color: '#fff', fontWeight: 'bold' },
  lista: { flex: 1 },
  itemProducto: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 10,
  },
  itemNombre: { fontSize: 16, fontWeight: '600' },
  itemDetalle: { fontSize: 13, color: '#666' },
  vacio: { textAlign: 'center', color: '#999', marginTop: 20 },
});