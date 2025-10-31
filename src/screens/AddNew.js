import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Alert, ScrollView, StatusBar, Dimensions, ToastAndroid } from 'react-native';
import axios from 'axios';
import ImageCropPicker from 'react-native-image-crop-picker';
import { Header } from 'react-native-elements';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AddNew = () => {
    const navigation = useNavigation();
    const [partNumber, setPartNumber] = useState('');
    const [qtyReceived, setQtyReceived] = useState('');
    const [receiptTraveller, setReceiptTraveller] = useState('');
    const [po, setPO] = useState('');
    const [remarks, setRemarks] = useState('');
    const [imageUri, setImageUri] = useState(null);
    const [imageName, setImageName] = useState(null);
    const [badge, setBadge] = useState('');
    const [packingList, setPackingList] = useState('');

    // Refs for input fields
    const partNumberRef = useRef(null); // Ref for Part Number
    const qtyReceivedRef = useRef(null);
    const receiptTravellerRef = useRef(null);
    const poRef = useRef(null);
    const remarksRef = useRef(null);
    const packingListRef = useRef(null);

    const [lastInputTimePartNumber, setLastInputTimePartNumber] = useState(null);
    const [lastInputTimeQty, setLastInputTimeQty] = useState(null);
    const [lastInputTimeRT, setLastInputTimeRT] = useState(null);
    const [lastInputTimePO, setLastInputTimePO] = useState(null);
    const SCAN_THRESHOLD = 5; // Threshold in milliseconds

    useEffect(() => {
        const fetchUserData = async () => {
            const userData = await AsyncStorage.getItem('user_data');
            if (userData) {
                const { badge } = JSON.parse(userData);
                setBadge(badge);
            }
        };
    
        fetchUserData();
    }, []);    

    useEffect(() => {
        if (partNumber) {
            getLocationByPartNumber(partNumber);
        }
    }, [partNumber]);

    useEffect(() => {
        // Force the status bar color to be green
        StatusBar.setBackgroundColor('#00d163');
        StatusBar.setBarStyle('light-content');

        // Focus on Part Number input when the screen loads
        if (partNumberRef.current) {
            partNumberRef.current.focus();
        }
    }, []);

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleAddNew = async () => {
        if (isSubmitting) return; // Prevent duplicate submission
        setIsSubmitting(true); // Mark as submitting
    
        if (!partNumber || !qtyReceived || !receiptTraveller || !po || !packingList) {
            Alert.alert('Missing Information', 'Please fill in all fields.');
            setIsSubmitting(false);
            return;
        }
    
        try {
            const formData = new FormData();
            formData.append('part_number', partNumber);
            formData.append('qty_received', qtyReceived);
            formData.append('receipt_traveller', receiptTraveller);
            formData.append('po', po);
            formData.append('remarks_received', remarks);
            formData.append('packing_list', packingList);
            formData.append('badge', badge);
            if (imageUri) {
                formData.append('gambar', {
                    uri: imageUri,
                    type: 'image/jpeg',
                    name: imageName,
                });
            }
    
            console.log('Sending data to API:', formData);
    
            const response = await axios.post('http://win-psfc.cei.com.sg:3000/api/material/add', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
    
            // Check for a success or error message from the backend
            if (response.data && response.data.message) {
                ToastAndroid.showWithGravity(
                    'Success Input',
                    ToastAndroid.LONG,
                    ToastAndroid.BOTTOM
                );
                setTimeout(() => {
                    navigation.navigate('Receiving');
                    setIsSubmitting(false); // Reset submit state after navigation
                }, 1000);
            } else {
                // Display an error alert if no message is provided in the response
                Alert.alert('Error', 'Failed to add material.');
                setIsSubmitting(false);
            }
    
            // Reset fields
            setPartNumber('');
            setQtyReceived('');
            setReceiptTraveller('');
            setPO('');
            setRemarks('');
            setImageUri(null);
            setImageName(null);
            setPackingList('');
            qtyReceivedRef.current.focus();
    
        } catch (error) {
            console.error('Error adding new material:', error);
    
            // Check if the error has a response object and extract the error message
            const errorMessage = error.response?.data?.message || 'Failed to add material.';
            
            Alert.alert('Error', errorMessage); // Display the error message from the backend
            setIsSubmitting(false); // Reset submit state if error occurs
        }
    };
    
  

    const getLocationByPartNumber = (partNumber) => {
        axios.get(`http://win-psfc.cei.com.sg:3000/api/material-master/location?part_number=${partNumber}`)
            .then(response => {
                console.log('Location response:', response.data);
            })
            .catch(error => {
                console.error('Error getting location:', error);
            });
    };

    const handleImageUpload = async () => {
        try {
            const selectedImage = await ImageCropPicker.openCamera({
                width: 300,
                height: 400,
                cropping: true,
                useFrontCamera: false,
            });
            const generatedImageName = selectedImage.filename || `image_${Date.now()}.jpg`;
            setImageUri(selectedImage.path);
            setImageName(generatedImageName);
            console.log('Selected Image URI:', selectedImage.path);
            console.log('Generated Image Name:', generatedImageName);
        } catch (error) {
            console.error('Error taking image:', error);
        }
    };

    const handlePartNumberChange = (text) => {
        const upperCaseText = text.toUpperCase(); // Mengubah teks menjadi huruf besar
        setPartNumber(upperCaseText);
    
        // Jika panjang teks mencapai 12 karakter, fokus otomatis pindah ke kolom Qty Received
        if (upperCaseText.length === 12) {
            console.log('Detected 12 characters in Part Number, moving focus to Qty Received');
            qtyReceivedRef.current.focus(); // Pindah fokus ke kolom Qty Received
        }
    
        const currentTime = new Date().getTime();
        const currentInputLength = upperCaseText.length;
    
        // Jika input panjang dan dilakukan dalam waktu cepat, kita anggap input dari scanner
        if (currentInputLength > 5 && lastInputTimePartNumber && (currentTime - lastInputTimePartNumber < SCAN_THRESHOLD)) {
            console.log('Detected scanner input, moving focus to Qty Received');
            qtyReceivedRef.current.focus(); // Fokus ke kolom Qty Received
        }
    
        setLastInputTimePartNumber(currentTime); // Simpan waktu input terakhir
    };    

    const handleQtyReceivedChange = (text) => {
        const currentTime = new Date().getTime();
        const currentInputLength = text.length;

        setQtyReceived(text);

        // Cek apakah input berasal dari scanner
        if (currentInputLength > 2 && lastInputTimeQty && (currentTime - lastInputTimeQty < SCAN_THRESHOLD)) {
            console.log('Detected scanner input for Qty Received, moving focus to Receipt Traveller');
            receiptTravellerRef.current.focus(); // Fokus ke kolom Receipt Traveller
        }

        setLastInputTimeQty(currentTime); // Simpan waktu input terakhir
    };

    const handleReceiptTravellerChange = (text) => {
        const currentTime = new Date().getTime();
        const currentInputLength = text.length;
    
        setReceiptTraveller(text);
    
        // Jika panjang teks mencapai 7 karakter, fokus otomatis pindah ke kolom PO
        if (currentInputLength === 7) {
            console.log('Detected 7 characters in Receipt Traveller, moving focus to PO');
            poRef.current.focus(); // Pindah fokus ke kolom PO
        }
    
        // Cek apakah input berasal dari scanner
        if (currentInputLength > 3 && lastInputTimeRT && (currentTime - lastInputTimeRT < SCAN_THRESHOLD)) {
            console.log('Detected scanner input for Receipt Traveller, moving focus to PO');
            poRef.current.focus(); // Fokus ke kolom PO
        }
    
        setLastInputTimeRT(currentTime); // Simpan waktu input terakhir
    };
    

    const handlePOChange = (text) => {
        const currentTime = new Date().getTime();
        const currentInputLength = text.length;
    
        setPO(text);
    
        // Jika panjang teks mencapai 10 karakter, fokus otomatis pindah ke kolom Sub Location
        if (currentInputLength === 10) {
            console.log('Detected 10 characters in PO, moving focus to Sub Location');
            remarksRef.current.focus(); // Pindah fokus ke kolom Sub Location
        }
    
        // Cek apakah input berasal dari scanner
        if (currentInputLength > 5 && lastInputTimePO && (currentTime - lastInputTimePO < SCAN_THRESHOLD)) {
            console.log('Detected scanner input for PO, moving focus to Remarks');
            remarksRef.current.focus(); // Fokus ke kolom Sub Location
        }
    
        setLastInputTimePO(currentTime); // Simpan waktu input terakhir
    };
    

    return (
        <View style={styles.container}>
            <StatusBar backgroundColor="#00d163" barStyle="light-content" />
            <Header
                leftComponent={
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Image source={require('../assets/icon/back.png')} style={{ width: 24, height: 24 }} />
                    </TouchableOpacity>
                }
                centerComponent={{ text: 'Add New', style: { color: '#fff', fontSize: 18, fontWeight: 'bold' } }}
                containerStyle={styles.headerContainer}
            />
            <ScrollView contentContainerStyle={styles.scrollContainer}>
                <View style={styles.inputContainer}>
                <TextInput
                        ref={partNumberRef}
                        style={styles.input}
                        placeholder="Part Number"
                        placeholderTextColor="#999" // Tambahkan ini
                        value={partNumber}
                        onChangeText={handlePartNumberChange}
                        returnKeyType="next"
                        onSubmitEditing={() => qtyReceivedRef.current.focus()}
                    />
                    <TextInput
                        ref={qtyReceivedRef}
                        style={styles.input}
                        placeholder="Qty Received"
                        placeholderTextColor="#999" // Tambahkan ini
                        keyboardType="numeric"
                        value={qtyReceived}
                        onChangeText={handleQtyReceivedChange}
                        returnKeyType="next"
                        onSubmitEditing={() => receiptTravellerRef.current.focus()}
                    />
                    <TextInput
                        ref={receiptTravellerRef}
                        style={styles.input}
                        placeholder="Receipt Traveller (RT)"
                        placeholderTextColor="#999" // Tambahkan ini
                        value={receiptTraveller}
                        onChangeText={handleReceiptTravellerChange}
                        returnKeyType="next"
                        onSubmitEditing={() => poRef.current.focus()}
                    />
                    <TextInput
                        ref={poRef}
                        style={styles.input}
                        placeholder="PO"
                        placeholderTextColor="#999" // Tambahkan ini
                        value={po}
                        onChangeText={handlePOChange}
                        returnKeyType="next"
                        onSubmitEditing={() => remarksRef.current.focus()}
                    />
                    <TextInput
                        ref={remarksRef}
                        style={styles.input}
                        placeholder="Sub Location"
                        placeholderTextColor="#999" // Tambahkan ini
                        value={remarks}
                        onChangeText={text => setRemarks(text)}
                        returnKeyType="done"
                        onSubmitEditing={handleAddNew}
                    />

<TextInput
                        ref={packingListRef}
                        style={styles.input}
                        placeholder="Packing List"
                        placeholderTextColor="#999" // Tambahkan ini
                        value={packingList}
                        onChangeText={text => setPackingList(text)}
                        returnKeyType="done"
                        onSubmitEditing={handleAddNew}
                    />
                    <View style={styles.imageContainer}>
                        {imageUri ? (
                            <Image source={{ uri: imageUri }} style={styles.image} />
                        ) : (
                            <Text style={styles.noImageText}>No Image</Text>
                        )}
                    </View>
                    <TouchableOpacity style={styles.addButton} onPress={handleImageUpload}>
                        <Text style={styles.buttonText}>Take Picture</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.addButton} onPress={handleAddNew}>
                        <Text style={styles.buttonText}>Add New</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    scrollContainer: {
        flexGrow: 1,
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    noImageText: {
        fontSize: 16,
        color: '#777',
    },
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    headerContainer: {
        backgroundColor: '#00d163', // Set header background color to match the status bar
        width: Dimensions.get('window').width,
        borderBottomColor: 'transparent', // Optional: remove header bottom border
    },
    inputContainer: {
        paddingHorizontal: 16,
    },
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
        padding: 12,
        marginBottom: 15,
        fontSize: 16,
        color: '#000', // Pastikan warna teks hitam
        backgroundColor: '#fff', // Pastikan background putih
        placeholderTextColor: '#999', // Warna placeholder yang jelas
    },
    addButton: {
        backgroundColor: '#00d163',
        paddingVertical: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 10,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    imageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    image: {
        width: 200,
        height: 200,
        borderRadius: 10,
    },
});

export default AddNew;