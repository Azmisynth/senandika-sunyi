import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getDestination, listPublishedDestinations } from '../lib/ApiService';
import { compareDestinations, visitNeeds } from '../lib/compareDestinations';
import { Button, colors, Loading, Notice, Panel, VisitorScreen, visitorStyles } from './VisitorUI';

export default function CompareScreen({ route, navigation }) {
  const { slug } = route.params;
  const [first, setFirst] = useState(null);
  const [places, setPlaces] = useState([]);
  const [otherSlug, setOtherSlug] = useState('');
  const [needId, setNeedId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getDestination(slug), listPublishedDestinations()]).then(([place, published]) => {
      if (!active) return;
      setFirst(place);
      setPlaces(published.filter((item) => item.slug !== slug));
      setLoading(false);
    }).catch(() => {
      if (active) { setError('Destinations could not be loaded.'); setLoading(false); }
    });
    return () => { active = false; };
  }, [slug]);

  async function generate() {
    if (busy || !otherSlug || !needId) return;
    const need = visitNeeds.find((item) => item.id === needId);
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const other = await getDestination(otherSlug);
      setResult(await compareDestinations(first, other, need));
    } catch (failure) {
      setError(failure.message || 'The comparison could not be generated.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <VisitorScreen title="Compare places" subtitle="Choose what matters for your visit" onBack={() => navigation.goBack()}>
      {loading ? <Loading label="Loading destinations" /> : (
        <View style={visitorStyles.form}>
          {first && <Text style={styles.first}>Starting with <Text style={styles.strong}>{first.title}</Text></Text>}
          <View style={styles.section}>
            <Text style={styles.heading}>Compare with</Text>
            {places.length ? places.map((place) => (
              <Pressable key={place.slug} accessibilityRole="radio" accessibilityState={{ checked: otherSlug === place.slug }}
                onPress={() => { setOtherSlug(place.slug); setResult(null); }} style={[styles.choice, otherSlug === place.slug && styles.chosen]}>
                <Text style={styles.choiceTitle}>{place.title}</Text>
                <Text style={styles.caption}>{place.category}</Text>
              </Pressable>
            )) : <Text style={visitorStyles.body}>Another published destination is needed before you can compare.</Text>}
          </View>
          <View style={styles.section}>
            <Text style={styles.heading}>Your visit</Text>
            {visitNeeds.map((need) => (
              <Pressable key={need.id} accessibilityRole="radio" accessibilityState={{ checked: needId === need.id }}
                onPress={() => { setNeedId(need.id); setResult(null); }} style={[styles.choice, needId === need.id && styles.chosen]}>
                <Text style={styles.choiceTitle}>{need.label}</Text>
              </Pressable>
            ))}
          </View>
          <Button label="Generate comparison" onPress={generate} busy={busy} disabled={!first || !otherSlug || !needId} />
          <Notice>{error}</Notice>
          {result && (
            <Panel icon="git-compare-outline" title="For your visit">
              <Text style={styles.answer}>{result.answer}</Text>
              <Text style={styles.caption}>Sources: {result.sources.join(' · ')}</Text>
              <Text style={styles.caption}>AI guidance based on available information. Check details with each destination before visiting.</Text>
            </Panel>
          )}
        </View>
      )}
    </VisitorScreen>
  );
}

const styles = StyleSheet.create({
  first: { ...visitorStyles.body, color: colors.ink },
  strong: { fontWeight: '700' },
  section: { gap: 8 },
  heading: { ...visitorStyles.section, fontSize: 23 },
  choice: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, gap: 3 },
  chosen: { borderColor: colors.moss, backgroundColor: '#EDF1E8' },
  choiceTitle: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  answer: { color: colors.ink, fontSize: 15, lineHeight: 24 },
});
