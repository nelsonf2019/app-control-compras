import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

interface Props {
  visible: boolean;
  onScanned: (codigo: string) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ visible, onScanned, onClose }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [escaneado, setEscaneado] = React.useState(false);

  React.useEffect(() => {
    if (visible) setEscaneado(false);
  }, [visible]);

  if (!permission) {
    return null;
  }

  if (!permission.granted) {
    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.centro}>
          <Text style={styles.texto}>Necesitamos permiso de cámara para escanear</Text>
          <TouchableOpacity style={styles.boton} onPress={requestPermission}>
            <Text style={styles.botonTexto}>Dar permiso</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botonCancelar} onPress={onClose}>
            <Text style={styles.botonTexto}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (escaneado) return;
    setEscaneado(true);
    onScanned(data);
  };

  return (
    <Modal visible={visible} animationType="slide">
      <View style={styles.container}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
          }}
          onBarcodeScanned={handleBarcodeScanned}
        />
        <View style={styles.overlay}>
          <View style={styles.marco} />
          <Text style={styles.instrucciones}>Apuntá al código de barras</Text>
          <TouchableOpacity style={styles.botonCancelar} onPress={onClose}>
            <Text style={styles.botonTexto}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centro: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  texto: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  marco: {
    width: 250,
    height: 150,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  instrucciones: {
    color: '#fff',
    fontSize: 16,
    marginTop: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 8,
  },
  boton: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    padding: 12,
    paddingHorizontal: 24,
    marginBottom: 10,
  },
  botonCancelar: {
    backgroundColor: '#666',
    borderRadius: 8,
    padding: 12,
    paddingHorizontal: 24,
    marginTop: 20,
  },
  botonTexto: { color: '#fff', fontWeight: 'bold', textAlign: 'center' },
});