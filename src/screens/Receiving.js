import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, RefreshControl, Alert, ToastAndroid, TouchableOpacity, Modal, TextInput, StatusBar } from 'react-native';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNPrint from 'react-native-print';
import RNFetchBlob from 'rn-fetch-blob';

const SkeletonPlaceholder = () => (
    <View style={styles.skeletonCard}>
        <View style={styles.skeletonImage} />
        <View style={styles.skeletonContent}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonDate} />
        </View>
    </View>
);

const getBarcodeBase64 = async (text) => {
    try {
        let imageUrl = `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(text)}&scale=2&height=8&includetext=false`;
        const resp = await RNFetchBlob.config({
            fileCache: true,
        }).fetch('GET', imageUrl);
        const base64 = await resp.base64();
        return 'data:image/png;base64,' + base64;
    } catch (error) {
        console.error('Error generating barcode:', error);
        return null;
    }
};

const Receiving = () => {
    const [materials, setMaterials] = useState([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [qtyModalVisible, setQtyModalVisible] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState(null);
    const [qtyIssue, setQtyIssue] = useState('');
    const [editPartId, setEditPartId] = useState('');
    const [editQuantity, setEditQuantity] = useState('');
    const [editLocation, setEditLocation] = useState('');
    const navigation = useNavigation();
    const qtyInputRef = useRef(null);

    const fetchData = async () => {
        setIsRefreshing(true);
        setLoading(true);
        try {
            const response = await axios.get('http://10.64.2.51:3000/api/material-receivings');
            const apiResponse = response.data;
            
            if (apiResponse.success && Array.isArray(apiResponse.data)) {
                setMaterials(apiResponse.data.sort((a, b) => b.id_received - a.id_received));
            } else {
                console.error('Data received is not in expected format:', apiResponse);
                setMaterials([]); 
            }
        } catch (error) {
            console.error('Error fetching data:', error);
            setMaterials([]); 
        } finally {
            setIsRefreshing(false);
            setLoading(false);
        }
    };

    useFocusEffect(
        React.useCallback(() => {
            fetchData();
        }, [])
    );

    const onRefresh = () => {
        fetchData();
        ToastAndroid.show('Data dimuat ulang', ToastAndroid.SHORT);
    };

    const openModal = (material) => {
        if (materials[0]?.id_received === material.id_received) {
            setSelectedMaterial(material);
            setModalVisible(true);
        }
    };

    const closeModal = () => {
        setSelectedMaterial(null);
        setModalVisible(false);
    };

    const openQtyModal = () => {
        setQtyModalVisible(true);
    };

    const closeQtyModal = () => {
        setQtyModalVisible(false);
        setQtyIssue('');
    };

    const openEditModal = () => {
        if (selectedMaterial) {
            setEditPartId(String(selectedMaterial.part_id || ''));
            setEditQuantity(String(selectedMaterial.qty || ''));
            setEditLocation(selectedMaterial.loc || '');
        }
        setEditModalVisible(true);
    };

    const closeEditModal = () => {
        setEditModalVisible(false);
        setEditPartId('');
        setEditQuantity('');
        setEditLocation('');
    };

    const handleSaveEdit = async () => {
        if (!selectedMaterial) return;

        const updatedMaterial = {
            ...selectedMaterial,
            part_id: parseInt(editPartId, 10),
            qty: parseInt(editQuantity, 10),
            loc: editLocation,
        };

        try {
            await axios.put(`http://10.64.2.51:3000/api/material-receivings/${selectedMaterial.id_received}`, updatedMaterial);
            setMaterials((prevMaterials) =>
                prevMaterials.map((material) =>
                    material.id_received === selectedMaterial.id_received ? updatedMaterial : material
                )
            );
            closeEditModal();
            closeModal();
            ToastAndroid.show('Material berhasil diupdate!', ToastAndroid.SHORT);
        } catch (error) {
            console.error('Error updating material:', error);
            Alert.alert('Error', 'Gagal mengupdate material.');
        }
    };
    
    const confirmDeleteMaterial = () => {
        Alert.alert('Konfirmasi Hapus', 'Apakah Anda yakin ingin menghapus item ini?',
            [
                { text: 'Batal', style: 'cancel' },
                { text: 'Hapus', onPress: () => deleteMaterial() },
            ],
            { cancelable: true }
        );
    };
    
    const deleteMaterial = async () => {
        if (!selectedMaterial) return;
    
        try {
            await axios.delete(`http://10.64.2.51:3000/api/material-receivings/${selectedMaterial.id_received}`);
            setMaterials((prevMaterials) =>
                prevMaterials.filter((material) => material.id_received !== selectedMaterial.id_received)
            );
            closeModal();
            ToastAndroid.show('Material berhasil dihapus!', ToastAndroid.SHORT);
        } catch (error) {
            console.error('Error deleting material:', error);
            Alert.alert('Error', 'Gagal menghapus material.');
        }
    };
    
    const handlePrintLabel = async () => {
        if (!selectedMaterial) return;
    
        if (!qtyIssue || isNaN(qtyIssue) || Number(qtyIssue) <= 0) {
            Alert.alert('Jumlah Tidak Valid', 'Masukkan jumlah yang valid.');
            return;
        }
    
        const barcodeInternalSNBase64 = await getBarcodeBase64(selectedMaterial.internal_sn);
        const barcodePartIdBase64 = await getBarcodeBase64(selectedMaterial.part_id);
    
        if (!barcodeInternalSNBase64 || !barcodePartIdBase64) {
            Alert.alert('Error', 'Gagal membuat barcode. Coba lagi.');
            return;
        }

        const html = `
            <html><head><style>
                body { font-size: 7px; } .barcode { width: 190px; height: 20px; }
                h6 { margin: 0; padding: 5px; padding-left: 18px; font-size: 13px; color: black; }
                .small-text { font-size: 13px; padding-left: 18px; }
            </style></head><body>
                <table width="100%" cellpadding="0" cellspacing="0">
                    <tr><td width="100%"><h6><b>PT SURYA TEKNOLOGI [PTST]</b></h6></td><td width="20%"></td></tr>
                    <tr><td class="small-text" style="padding-top:2px;">S/N: ${selectedMaterial.internal_sn}</td><td></td></tr>
                    <tr><td colspan="2" class="small-text" style="padding-top:2px;"><img src="${barcodeInternalSNBase64}" class="barcode" /></td></tr>
                    <tr><td class="small-text" style="padding-top:2px;">P/N: ${selectedMaterial.part_id}</td><td></td></tr>
                    <tr><td colspan="2" class="small-text" style="padding-top:2px;"><img src="${barcodePartIdBase64}" class="barcode" /></td></tr>
                    <tr><td class="small-text" style="padding-top:2px;">PO: ${selectedMaterial.po}</td><td></td></tr>
                    <tr><td class="small-text" style="padding-top:2px;"><span style="margin-right: 60px;">RT: ${selectedMaterial.receipt_traveler}</span>Qty: ${qtyIssue}</td><td></td></tr>
                    <tr><td class="small-text" style="padding-top:2px; font-size: 9px;">Location:<span style="font-size: 9px;">${selectedMaterial.loc}</span></td></tr>
                    <tr><td colspan="2" class="small-text" style="padding-top:2px; font-size: 10px;">${selectedMaterial.description}</td></tr>
                </table>
            </body></html>`;

        try {
            await RNPrint.print({ html });
            closeModal();
            closeQtyModal();
        } catch (error) {
            console.error('Printing Error:', error);
            Alert.alert('Error', 'Gagal mencetak label.');
        }
    };

    const handleQtySubmit = () => {
        handlePrintLabel();
    };

    // Fungsi untuk merender konten utama
    const renderContent = () => {
        if (loading) {
            return (
                <>
                    <SkeletonPlaceholder />
                    <SkeletonPlaceholder />
                    <SkeletonPlaceholder />
                </>
            );
        }
        if (materials.length === 0) {
            return (
                <View style={styles.noDataContainer}>
                    <Image source={require('../assets/icon/not-found.png')} style={styles.noDataImage}/>
                    <Text style={styles.noDataText}>Material Tidak Ditemukan</Text>
                </View>
            );
        }
        return (
            <>
                {materials.map((material, index) => (
                    <View key={material.id_received} style={[styles.card, index === 0 ? styles.activeCard : styles.inactiveCard, index === 0 ? { marginTop: 20 } : null]}>
                        <Image
                            source={{ uri: material.gambar ? `http://10.64.3.1/SFC/PTST.Batam/${material.gambar}` : 'http://10.64.3.1/SFC/PTST.Batam/gambar/imagenf.jpg' }}
                            style={styles.gambar}
                        />
                        <View style={styles.content}>
                            <View style={styles.row}>
                                <Text style={styles.title}>{material.internal_sn}</Text>
                                {index === 0 && (
                                    <TouchableOpacity style={styles.moreTouchable} onPress={() => openModal(material)}>
                                        <Image source={require('../assets/icon/more.png')} style={styles.moreIcon} />
                                    </TouchableOpacity>
                                )}
                            </View>
                            <Text style={styles.partNumber}>Part ID: {material.part_id || 'Unknown'}</Text>
                            <Text style={styles.description}>Description: {material.description}</Text>
                            <Text style={styles.details}>Quantity: {material.qty}</Text>
                            <Text style={styles.details}>Location: {material.loc}</Text>
                            <Text style={styles.date}>{new Date(material.date_received).toLocaleDateString()}</Text>
                        </View>
                    </View>
                ))}
                <Text style={styles.endOfContentText}>That's all for now!</Text>
            </>
        );
    };

    return (
        <>
            <StatusBar backgroundColor="#00d163" barStyle="light-content" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Receiving</Text>
            </View>
            <ScrollView
                style={styles.scrollView}
                // PERBAIKAN: Gunakan contentContainerStyle untuk menangani layout saat kosong
                contentContainerStyle={materials.length === 0 && !loading ? styles.scrollViewEmpty : {}}
                refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
            >
                {renderContent()}
            </ScrollView>
            <TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate('AddNew')}>
                <Image source={require('../assets/icon/add-new.png')} style={styles.addIcon} />
            </TouchableOpacity>
            
            <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={closeModal}>
                <TouchableOpacity style={styles.modalOverlay} onPress={closeModal}>
                    <View style={styles.modalContainer}>
                        <TouchableOpacity style={styles.modalButton} onPress={openQtyModal}><Text style={[styles.modalButtonText, styles.printLabelText]}>Print Label</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.modalButton} onPress={confirmDeleteMaterial}><Text style={[styles.modalButtonText, styles.deleteButtonText]}>Delete</Text></TouchableOpacity> 
                    </View>
                </TouchableOpacity>
            </Modal>

            <Modal animationType="slide" transparent={true} visible={qtyModalVisible} onRequestClose={closeQtyModal}>
                <TouchableOpacity style={styles.qtyModalOverlay} onPress={closeQtyModal} activeOpacity={1}>
                    <TouchableOpacity style={styles.qtyModalContainer} activeOpacity={1} onPress={() => {}}>
                        <Text style={styles.qtyModalTitle}>Enter Qty Issue</Text>
                        <TextInput style={styles.qtyInput} placeholder="Quantity" keyboardType="numeric" value={qtyIssue} onChangeText={(text) => setQtyIssue(text.replace(/[^0-9]/g, ''))} ref={qtyInputRef} autoFocus={true} />
                        <TouchableOpacity style={styles.submitButton} onPress={handleQtySubmit}><Text style={styles.submitButtonText}>Submit</Text></TouchableOpacity>
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>

            <Modal animationType="slide" transparent={true} visible={editModalVisible} onRequestClose={closeEditModal}>
                <View style={styles.editModalOverlay}>
                    <View style={styles.editModalContainer}>
                        <Text style={styles.editModalTitle}>Edit Material</Text>
                        <TextInput style={styles.input} placeholder="Part ID" keyboardType="numeric" value={editPartId} onChangeText={setEditPartId} />
                        <TextInput style={styles.input} placeholder="Quantity" keyboardType="numeric" value={editQuantity} onChangeText={(text) => setEditQuantity(text.replace(/[^0-9]/g, ''))} />
                        <TextInput style={styles.input} placeholder="Location" value={editLocation} onChangeText={setEditLocation} />
                        <TouchableOpacity style={styles.saveButton} onPress={handleSaveEdit}><Text style={styles.saveButtonText}>Save</Text></TouchableOpacity>
                        <TouchableOpacity style={styles.cancelButton} onPress={closeEditModal}><Text style={styles.cancelButtonText}>Cancel</Text></TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    noDataImage: {
        width: 150,
        height: 150,
        marginBottom: 20,
        opacity: 0.5,
    },
    // PERBAIKAN: Style baru untuk ScrollView saat kosong
    scrollViewEmpty: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    activeCard: { borderColor: '#00d163', borderWidth: 2, backgroundColor: '#fff' },
    inactiveCard: { borderColor: '#ddd', borderWidth: 1, backgroundColor: '#f5f5f5', opacity: 0.6 },
    header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#00d163' },
    backButton: { marginRight: 10 },
    backIcon: { width: 24, height: 24 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
    scrollView: { flex: 1, backgroundColor: '#f0f2f5' },
    // PERBAIKAN: Menghapus flex dan marginTop agar layout ditangani oleh scrollViewEmpty
    noDataContainer: { alignItems: 'center' },
    noDataText: { fontSize: 18, fontWeight: 'bold', color: '#666' },
    card: { backgroundColor: '#fff', borderRadius: 15, padding: 0, marginBottom: 20, marginHorizontal: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2, }, shadowOpacity: 0.25, shadowRadius: 3.84, elevation: 5, overflow: 'hidden', },
    gambar: { width: '100%', height: 200, resizeMode: 'cover' },
    content: { padding: 16 },
    title: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 8 },
    partNumber: { fontSize: 16, color: '#4CAF50', marginBottom: 5 },
    description: { fontSize: 14, color: '#666', marginBottom: 5 },
    details: { fontSize: 14, color: '#333', marginBottom: 5 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    moreIcon: { width: 18, height: 18 },
    date: { fontSize: 12, color: '#999', marginTop: 10 },
    addButton: { position: 'absolute', right: 20, bottom: 20, width: 50, height: 50, backgroundColor: '#00d163', borderRadius: 25, justifyContent: 'center', alignItems: 'center', elevation: 5 },
    addIcon: { width: 20, height: 20, tintColor: '#fff' },
    modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
    modalContainer: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, alignItems: 'center' },
    modalButton: { width: '100%', padding: 15, borderBottomWidth: 1, borderColor: '#ccc', alignItems: 'center' },
    modalButtonText: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    deleteButtonText: { color: 'red' },
    printLabelText: { color: 'green' },
    qtyModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
    qtyModalContainer: { backgroundColor: '#fff', padding: 20, borderRadius: 10, width: '80%', alignItems: 'center' },
    qtyModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 10 },
    qtyInput: { borderWidth: 1, borderColor: '#ddd', borderRadius: 5, padding: 10, fontSize: 16, color: '#333', width: '100%', marginBottom: 20, textAlign: 'center' },
    submitButton: { backgroundColor: '#00d163', padding: 10, borderRadius: 5, alignItems: 'center', width: '100%' },
    submitButtonText: { color: '#fff', fontSize: 16 },
    skeletonCard: { backgroundColor: '#e0e0e0', borderRadius: 15, padding: 0, marginBottom: 20, marginHorizontal: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84, elevation: 5, overflow: 'hidden' },
    skeletonImage: { width: '100%', height: 200, backgroundColor: '#c0c0c0' },
    skeletonContent: { padding: 16 },
    skeletonTitle: { width: '60%', height: 18, backgroundColor: '#c0c0c0', borderRadius: 4, marginBottom: 8 },
    skeletonLine: { width: '100%', height: 14, backgroundColor: '#c0c0c0', borderRadius: 4, marginBottom: 5 },
    skeletonDate: { width: '40%', height: 12, backgroundColor: '#c0c0c0', borderRadius: 4, marginTop: 10 },
    editModalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
    editModalContainer: { backgroundColor: '#fff', padding: 20, borderRadius: 10, width: '80%', alignItems: 'center' },
    editModalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 10 },
    input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 5, padding: 10, width: '100%', marginBottom: 15, fontSize: 16, color: '#333' },
    saveButton: { backgroundColor: '#00d163', padding: 10, borderRadius: 5, alignItems: 'center', width: '100%', marginBottom: 10 },
    saveButtonText: { color: '#fff', fontSize: 16 },
    cancelButton: { alignItems: 'center', padding: 10 },
    cancelButtonText: { color: 'red', fontSize: 16 },
    endOfContentText: { textAlign: 'center', fontSize: 16, color: '#666', marginTop: 20, marginBottom: 20 },
});

export default Receiving;
