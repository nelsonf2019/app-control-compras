import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { obtenerCompras, obtenerItemsDeCompra, CompraConItems } from '../db/database';

export default function ScreenStatistics() {
  const [compras, setCompras] = useState<CompraConItems[]>([]);
  const [compraSeleccionada, setCompraSeleccionada] = useState<CompraConItems | null>(null);
  const [itemsDetalle, setItemsDetalle] = useState<any[]>([]);
  const navigation = useNavigation<any>();

  useFocusEffect(
    useCallback(() => {
      setCompras(obtenerCompras());
    }, [])
  );

  const formatearFecha = (fechaISO: string) => {
    const f = new Date(fechaISO);
    return f.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const totalGastadoGeneral = compras.reduce((acc, c) => acc + c.total, 0);

  const abrirDetalle = (compra: CompraConItems) => {
    const items = obtenerItemsDeCompra(compra.id);
    setItemsDetalle(items);
    setCompraSeleccionada(compra);
  };

  const cerrarDetalle = () => {
    setCompraSeleccionada(null);
    setItemsDetalle([]);
  };

  const totalUnidades = itemsDetalle.reduce((acc, item) => acc + (item.cantidad || 0), 0);

  const handleRepetirCompra = () => {
    if (!compraSeleccionada) return;

    // Armamos la lista para mandar a la pantalla de Compra
    const itemsParaRepetir = itemsDetalle.map((item) => ({
      productoId: item.productoId,
      cantidad: item.cantidad.toString(),
      precioUnitario: item.precioUnitario.toString(),
    }));

    cerrarDetalle();
    navigation.navigate('Compra', { itemsParaRepetir });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Estadísticas</Text>
      <Text style={styles.resumenGeneral}>
        Total histórico: ${totalGastadoGeneral.toFixed(2)} en {compras.length} compras
      </Text>

      <FlatList
        data={compras}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => abrirDetalle(item)}>
            <View style={styles.filaHeader}>
              <Text style={styles.fecha}>{formatearFecha(item.fecha)}</Text>
              <Text style={styles.total}>${item.total.toFixed(2)}</Text>
            </View>
            <Text style={styles.detalle}>🏪 {item.supermercado}</Text>
            <Text style={styles.detalle}>💳 {item.metodoPago}</Text>
            {item.descuentoPorcentaje > 0 && (
              <Text style={styles.descuento}>
                Descuento {item.descuentoPorcentaje}% (antes ${item.totalSinDescuento.toFixed(2)})
              </Text>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.vacio}>Todavía no guardaste ninguna compra</Text>
        }
      />

      <Modal visible={compraSeleccionada !== null} animationType="slide">
        <View style={styles.modalContainer}>
          {compraSeleccionada && (
            <>
              <Text style={styles.title}>{formatearFecha(compraSeleccionada.fecha)}</Text>
              <Text style={styles.detalle}>🏪 {compraSeleccionada.supermercado} · 💳 {compraSeleccionada.metodoPago}</Text>
              <Text style={styles.totalUnidades}>Total de unidades: {totalUnidades}</Text>

              <FlatList
                data={itemsDetalle}
                keyExtractor={(item) => item.id.toString()}
                style={{ flex: 1, marginTop: 10 }}
                renderItem={({ item }) => (
                  <View style={styles.itemDetalleRow}>
                    <Text style={styles.itemNombre}>{item.nombre}</Text>
                    <Text style={styles.itemInfo}>
                      {item.cantidad} x ${item.precioUnitario} = ${item.subtotal.toFixed(2)}
                    </Text>
                  </View>
                )}
              />

              <Text style={styles.total}>Total: ${compraSeleccionada.total.toFixed(2)}</Text>

              <TouchableOpacity style={styles.botonRepetir} onPress={handleRepetirCompra}>
                <Text style={styles.botonTexto}>🔁 Repetir esta compra</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.botonCerrar} onPress={cerrarDetalle}>
                <Text style={styles.botonTexto}>Cerrar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 16 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 4 },
  resumenGeneral: { fontSize: 14, color: '#666', marginBottom: 12 },
  card: {
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  filaHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  fecha: { fontSize: 15, fontWeight: '600' },
  total: { fontSize: 18, fontWeight: 'bold', color: '#059669' },
  detalle: { fontSize: 13, color: '#444', marginTop: 2 },
  descuento: { fontSize: 12, color: '#e11d48', marginTop: 4 },
  vacio: { textAlign: 'center', color: '#999', marginTop: 20 },
  modalContainer: { flex: 1, paddingTop: 60, paddingHorizontal: 16 },
  totalUnidades: { fontSize: 15, fontWeight: '600', marginTop: 10, color: '#4F46E5' },
  itemDetalleRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 8,
  },
  itemNombre: { fontSize: 14, fontWeight: '600' },
  itemInfo: { fontSize: 13, color: '#666' },
  botonRepetir: {
    backgroundColor: '#059669',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  botonCerrar: {
    backgroundColor: '#999',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  botonTexto: { color: '#fff', fontWeight: 'bold' },
});