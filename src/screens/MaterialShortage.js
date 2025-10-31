import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import SkeletonPlaceholder from 'react-native-skeleton-placeholder';

const MaterialShortageScreen = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigation = useNavigation();
    const colors = ['#00d163', '#FFA500', '#FFD700']; // Array warna: hijau, oranye, kuning

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await fetch('http://win-psfc.cei.com.sg:3000/api/material/material-shortage/older-than-7-days');
                const result = await response.json();
                setData(result);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.navbar}>
                <TouchableOpacity onPress={() => navigation.navigate('Dashboard')}>
                    <Image source={require('../assets/icon/back.png')} style={styles.backIcon} />
                </TouchableOpacity>
                <Text style={styles.navbarTitle}>Material Shortage</Text>
            </View>
            {loading ? (
                <ScrollView>
                    <SkeletonPlaceholder>
                        <View style={styles.skeletonCard} />
                        <View style={styles.skeletonCard} />
                        <View style={styles.skeletonCard} />
                    </SkeletonPlaceholder>
                </ScrollView>
            ) : (
                <ScrollView>
                    {data.map((item, index) => (
                        <View key={item.id} style={styles.card}>
                            <View style={styles.cardContent}>
                                <View style={[styles.iconContainer, { backgroundColor: colors[index % colors.length] }]}>
                                    <Image source={require('../assets/icon/part.png')} style={styles.partIcon} />
                                </View>
                                <View style={styles.textContainer}>
                                    <Text style={styles.partNumber}>{item.part_number}</Text>
                                    <Text style={styles.partDesc}>{item.part_desc}</Text>
                                    <Text style={styles.partDesc}>
    <Text style={styles.qtyShort}>QTY Short: </Text>
    {item.qty_short}
</Text>
                                    <Text style={styles.dateMissed}>Missed on: {item.date_missed}</Text>
                                </View>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    navbar: {
        height: 60,
        backgroundColor: '#00d163',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        marginBottom: 30,
    },
    qtyShort:{
        fontWeight: 'bold', // Ini membuat teks menjadi bold
        fontSize: 16, 
    },
    backIcon: {
        width: 24,
        height: 24,
        resizeMode: 'contain',
        marginRight: 10,
    },
    navbarTitle: {
        fontSize: 20,
        color: '#fff',
        fontWeight: 'bold',
    },
    card: {
        padding: 20,
        marginBottom: 15,
        backgroundColor: '#fff',
        borderRadius: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
        marginHorizontal: 20,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        padding: 10,
        borderRadius: 10,
        marginRight: 15,
    },
    partIcon: {
        width: 40,
        height: 40,
        resizeMode: 'contain',
    },
    textContainer: {
        flex: 1,
    },
    skeletonCard: {
        height: 100,
        borderRadius: 10,
        marginBottom: 15,
        marginHorizontal: 20,
    },
    partNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    partDesc: {
        fontSize: 16,
        color: '#666',
    },
    dateMissed: {
        fontSize: 14,
        color: '#888',
        marginTop: 5,
    },
});

export default MaterialShortageScreen;
