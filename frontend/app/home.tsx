import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useCity } from '../src/context/CityContext';
import { useAuth } from '../src/context/AuthContext';
import { listProviders, type ProviderDTO } from '../src/services/api';

export default function HomeScreen() {
  const router = useRouter();
  const { city } = useCity();
  const { user, logout } = useAuth();
  const [providers, setProviders] = useState<ProviderDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!city) { router.replace('/city-select'); return; }
    setLoading(true);
    listProviders({ lat: city.lat, lng: city.lng, radius: 20, city: city.code, limit: 50 })
      .then((r) => setProviders(r.providers))
      .finally(() => setLoading(false));
  }, [city?.code]);

  if (!city) return null;

  return (
    <SafeAreaView style={styles.container} testID="home-screen">
      <View style={styles.header}>
        <View>
          <Text style={styles.location}>📍 {city.name}, {city.country}</Text>
          <Text style={styles.greeting}>Hi, {user?.name || 'there'}</Text>
        </View>
        <TouchableOpacity testID="change-city-btn" onPress={() => router.push('/city-select')}>
          <Text style={styles.action}>Change</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.section}>Workshops near you</Text>

      {loading ? <ActivityIndicator style={{ marginTop: 40 }} size="large" /> : (
        <FlatList
          testID="providers-list"
          data={providers}
          keyExtractor={(p) => p.slug}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`provider-card-${item.slug}`} style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardName}>{item.name}{item.isVerified ? ' ✓' : ''}</Text>
                <Text style={styles.cardMeta}>⭐ {item.ratingAvg.toFixed(1)} • {item.reviewsCount} reviews</Text>
                <Text style={styles.cardMeta}>{item.distance?.toFixed(1)} km away • ~{item.eta} min</Text>
                <Text style={styles.cardPrice}>from €{item.priceFrom}</Text>
              </View>
              <View style={[styles.statusDot, { backgroundColor: item.isOnline ? '#22c55e' : '#9ca3af' }]} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No workshops nearby. Try another city.</Text>}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}
        />
      )}

      <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign out</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  location: { fontSize: 12, color: '#888' },
  greeting: { fontSize: 22, fontWeight: '800', color: '#0b0b0b', marginTop: 2 },
  action: { color: '#0066cc', fontSize: 14, fontWeight: '600' },
  section: { fontSize: 14, fontWeight: '700', color: '#666', paddingHorizontal: 20, marginTop: 12, marginBottom: 8, letterSpacing: 0.5 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fafafa', borderRadius: 14, padding: 16, marginBottom: 10, minHeight: 100 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#0b0b0b' },
  cardMeta: { fontSize: 12, color: '#666', marginTop: 4 },
  cardPrice: { fontSize: 14, fontWeight: '700', color: '#0b0b0b', marginTop: 8 },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
  logoutBtn: { position: 'absolute', bottom: 24, left: 20, right: 20, backgroundColor: '#0b0b0b', borderRadius: 12, padding: 14, alignItems: 'center', minHeight: 48 },
  logoutText: { color: '#fff', fontWeight: '700' },
});
