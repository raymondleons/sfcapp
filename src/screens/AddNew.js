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

    const qtyReceivedRef = useRef(null);
    const receiptTravellerRef = useRef(null);
    const poRef = useRef(null);
    const remarksRef = useRef(null);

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

    const handleAddNew = async () => {
        if (!partNumber || !qtyReceived || !receiptTraveller || !po) {
            Alert.alert('Missing Information', 'Please fill in all fields.');
            return;
        }
    
        try {
            const formData = new FormData();
            formData.append('part_number', partNumber);
            formData.append('qty_received', qtyReceived);
            formData.append('receipt_traveller', receiptTraveller);
            formData.append('po', po);
            formData.append('remarks_received', remarks);
            formData.append('badge', badge); // Include the badge
            if (imageUri) {
                formData.append('gambar', {
                    uri: imageUri,
                    type: 'image/jpeg',
                    name: imageName,
                });
            }
    
            console.log('Sending data to API:', formData);
    
            await axios.post('http://win-psfc.cei.com.sg:3000/api/material/add', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
    
            ToastAndroid.showWithGravity(
                'Success Input',
                ToastAndroid.LONG,
                ToastAndroid.BOTTOM
            );
    
            // Navigate to Receiving screen after a short delay to allow the toast to be visible for a moment
            setTimeout(() => {
                navigation.navigate('Receiving');
            }, 1000); // 1 second delay
            setPartNumber('');
            setQtyReceived('');
            setReceiptTraveller('');
            setPO('');
            setRemarks('');
            setImageUri(null);
            setImageName(null);
            qtyReceivedRef.current.focus();
        } catch (error) {
            console.error('Error adding new material:', error);
            Alert.alert('Error', 'Failed to add material.');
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
                        style={styles.input}
                        placeholder="Part Number"
                        value={partNumber}
                        onChangeText={(text) => {
                            setPartNumber(text);
                            if (text.length === 10) {
                                qtyReceivedRef.current.focus();
                            }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => qtyReceivedRef.current.focus()}
                    />
                    <TextInput
                        ref={qtyReceivedRef}
                        style={styles.input}
                        placeholder="Qty Received"
                        keyboardType="numeric"
                        value={qtyReceived}
                        onChangeText={(text) => {
                            setQtyReceived(text);
                            if (text.length === 3) {
                                receiptTravellerRef.current.focus();
                            }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => receiptTravellerRef.current.focus()}
                    />
                    <TextInput
                        ref={receiptTravellerRef}
                        style={styles.input}
                        placeholder="Receipt Traveller (RT)"
                        keyboardType="numeric"
                        value={receiptTraveller}
                        onChangeText={(text) => {
                            setReceiptTraveller(text);
                            if (text.length === 7) {
                                poRef.current.focus();
                            }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => poRef.current.focus()}
                    />
                    <TextInput
                        ref={poRef}
                        style={styles.input}
                        placeholder="PO"
                        keyboardType="numeric"
                        value={po}
                        onChangeText={(text) => {
                            setPO(text);
                            if (text.length === 10) {
                                remarksRef.current.focus();
                            }
                        }}
                        returnKeyType="next"
                        onSubmitEditing={() => remarksRef.current.focus()}
                    />
                    <TextInput
                        ref={remarksRef}
                        style={styles.input}
                        placeholder="Remarks"
                        value={remarks}
                        onChangeText={text => setRemarks(text)}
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
        backgroundColor: '#00d163',
        width: Dimensions.get('window').width,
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
