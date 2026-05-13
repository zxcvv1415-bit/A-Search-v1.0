import { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { listCities, type CityDTO } from '../src/services/api';
import { useCity } from '../src/context/CityContext';

const FLAGS: Record<string, string> = { DE: '🇩🇪', AT: '🇦🇹', UA: '🇺🇦' };

export default function CitySelectScreen() {
  const router = useRouter();
  const { setCity } = useCity();
  const [cities, setCities] = useState<CityDTO[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listCities().then(setCities).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.includes(q) ||
      c.country.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.toLowerCase().includes(q)),
    );
  }, [cities, query]);

  const grouped = useMemo(() => {
    const order = ['DE', 'AT', 'UA'];
    return order.map((c) => ({ country: c, cities: filtered.filter((x) => x.country === c) }))
      .filter((g) => g.cities.length > 0);
  }, [filtered]);

  const onSelect = async (c: CityDTO) => {
    await setCity(c);
    router.replace('/home');
  };

  return (
    <SafeAreaView style={styles.container} testID="city-select-screen">
      <View style={styles.header}>
        <Text style={styles.title}>Choose your city</Text>
        <TextInput testID="city-search-input" style={styles.search} placeholder="Search city or country" value={query} onChangeText={setQuery} autoCapitalize="none" />
      </View>
      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          testID="city-list"
          data={grouped}
          keyExtractor={(g) => g.country}
          renderItem={({ item }) => (
            <View style={styles.group}>
              <Text style={styles.groupHeader}>{FLAGS[item.country] || '🌐'} {item.country}</Text>
              {item.cities.map((c) => (
                <TouchableOpacity key={c.code} testID={`city-item-${c.code}`} style={styles.row} onPress={() => onSelect(c)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cityName}>{c.name}</Text>
                    <Text style={styles.cityMeta}>{c.providersCount} verified workshops</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          contentContainerStyle={{ paddingBottom: 32 }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#0b0b0b', marginBottom: 16 },
  search: { borderWidth: 1, borderColor: '#e1e1e1', borderRadius: 12, padding: 12, fontSize: 16, backgroundColor: '#fafafa', minHeight: 48 },
  group: { marginTop: 12 },
  groupHeader: { fontSize: 12, fontWeight: '700', color: '#888', paddingHorizontal: 20, paddingVertical: 8, letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', minHeight: 60 },
  cityName: { fontSize: 16, fontWeight: '600', color: '#0b0b0b' },
  cityMeta: { fontSize: 12, color: '#888', marginTop: 2 },
  chevron: { fontSize: 24, color: '#bbb' },
});
