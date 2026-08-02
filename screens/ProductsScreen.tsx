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
import { insertarProducto, obtenerProductos } from '../db/database';
import { enviarACatalogo } from '../db/catalogoApi';
import { Producto } from '../types';

export default function ProductsScreen() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [nombre, setNombre] = useState('');
  const [marca, setMarca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [unidadMedida, setUnidadMedida] = useState('');
  const [precio, setPrecio] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');

  const cargarProductos = () => {
    setProductos(obtenerProductos());
  };

  // Recarga la lista cada vez que volvés a esta pestaña
  useFocusEffect(
    useCallback(() => {
      cargarProductos();
    }, [])
  );

  const handleGuardar = () => {
    if (!nombre.trim()) {
      Alert.alert('Falta el nombre', 'Ingresá el nombre del producto');
      return;
    }

    insertarProducto({
      codigoBarras: codigoBarras.trim() || null,
      nombre: nombre.trim(),
      marca: marca.trim(),
      categoria: categoria.trim(),
      unidadMedida: unidadMedida.trim(),
      ultimoPrecio: parseFloat(precio) || 0,
      ultimaFechaPrecio: new Date().toISOString(),
      favorito: false,
      activo: true,
    });
    // Enviar al catálogo compartido, si tiene código de barras
    if (codigoBarras.trim()) {
      enviarACatalogo({
        codigo_barras: codigoBarras.trim(),
        nombre: nombre.trim(),
        marca: marca.trim(),
        categoria: categoria.trim(),
        unidad_medida: unidadMedida.trim(),
      });
    }

    // Limpiar el formulario
    setNombre('');
    setMarca('');
    setCategoria('');
    setUnidadMedida('');
    setPrecio('');
    setCodigoBarras('');

    cargarProductos();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.title}>Productos</Text>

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

        <TouchableOpacity style={styles.boton} onPress={handleGuardar}>
          <Text style={styles.botonTexto}>Guardar Producto</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={productos}
        keyExtractor={(item) => item.id.toString()}
        style={styles.lista}
        renderItem={({ item }) => (
          <View style={styles.itemProducto}>
            <Text style={styles.itemNombre}>{item.nombre}</Text>
            <Text style={styles.itemDetalle}>
              {item.marca} · {item.categoria} · ${item.ultimoPrecio}
            </Text>
          </View>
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