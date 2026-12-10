import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { culturalVisitsEnabled, getLearningSkills } from '../lib/ApiService';
import { buildLearningCards, getLearningTheme, NEX_SOURCE } from '../lib/familyLearning.mjs';

export default function FamilyLearning({ destination }) {
  const theme = getLearningTheme(destination);
  const [result, setResult] = useState({ status: 'loading' });
  const [linkError, setLinkError] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!theme || !culturalVisitsEnabled) return;
    let active = true;
    setResult({ status: 'loading' });
    getLearningSkills().then(
      (value) => { if (active) setResult(value); },
      () => { if (active) setResult({ status: 'unavailable' }); },
    );
    return () => { active = false; };
  }, [theme]));

  if (!theme) return null;
  const cards = result.status === 'available' ? buildLearningCards(destination, theme, result.skills) : [];

  async function openSource() {
    setLinkError(false);
    try {
      await Linking.openURL(NEX_SOURCE);
    } catch {
      setLinkError(true);
    }
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>Family learning trail</Text>
      {cards.length ? cards.map((card) => (
        <View key={card.code} style={styles.card}>
          <View style={styles.focus}>
            <Text style={styles.skill}>{card.focus}</Text>
            <Text style={styles.stage}>{card.maxLevel === 1 ? 'Stage 1' : `Stages 1–${card.maxLevel}`}</Text>
          </View>
          <Text style={styles.title}>{card.title}</Text>
          <Text style={styles.body}>{card.body}</Text>
          {card.note ? <Text style={styles.note}>{card.note}</Text> : null}
          <Pressable accessibilityRole="link" onPress={openSource} style={styles.linkButton}>
            <Text style={styles.link}>Skill source · LangkahBelajar</Text>
          </Pressable>
        </View>
      )) : (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {culturalVisitsEnabled && result.status === 'loading'
            ? 'Loading family learning activities…'
            : 'Family learning activities are temporarily unavailable.'}
        </Text>
      )}
      {linkError ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>Could not open the LangkahBelajar documentation.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#B7BCAF', paddingTop: 15, marginTop: 23, gap: 9 },
  heading: { color: '#242A23', fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }), fontSize: 25, lineHeight: 29, letterSpacing: -0.45 },
  card: { padding: 13, gap: 6, borderRadius: 5, borderWidth: 1, borderColor: '#DCDDD1', backgroundColor: '#F4F4EC' },
  focus: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  skill: { color: '#2F493B', fontSize: 12, fontWeight: '600' },
  stage: { color: '#2F493B', backgroundColor: '#E4EADD', fontSize: 12, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 4 },
  title: { color: '#242A23', fontSize: 16, fontWeight: '600', lineHeight: 22 },
  body: { color: '#596456', fontSize: 14, lineHeight: 21 },
  note: { color: '#596456', fontSize: 13, lineHeight: 19, borderLeftWidth: 2, borderLeftColor: '#C9D0C0', paddingLeft: 8 },
  linkButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  link: { color: '#2F493B', fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
});
