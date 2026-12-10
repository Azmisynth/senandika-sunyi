import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { culturalVisitsEnabled, getCulturalVisit } from '../lib/ApiService';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Makassar',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Makassar',
});

function schedule(startAt, endAt) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const firstDay = dateFormat.format(start);
  const lastDay = dateFormat.format(end);
  const endLabel = firstDay === lastDay ? '' : `${lastDay}, `;
  return `${firstDay}, ${timeFormat.format(start)} – ${endLabel}${timeFormat.format(end)} WITA`;
}

export default function CulturalVisit({ slug }) {
  const [visit, setVisit] = useState(culturalVisitsEnabled ? { status: 'loading' } : null);
  const [linkError, setLinkError] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    getCulturalVisit(slug)
      .then((value) => {
        if (active) setVisit(value);
      })
      .catch(() => {
        if (active) setVisit({ status: 'unavailable' });
      });
    return () => {
      active = false;
    };
  }, [slug]));

  if (!visit) return null;
  const { event } = visit;

  async function openPartner() {
    setLinkError(false);
    try {
      await Linking.openURL(event.url);
    } catch {
      setLinkError(true);
    }
  }

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>Plan a cultural visit</Text>
      {event ? (
        <>
          <Text style={styles.title}>{event.title}</Text>
          <Text style={styles.body}>{schedule(event.startAt, event.endAt)}</Text>
          {event.sample ? <Text style={styles.meta}>Sample event for demonstration</Text> : null}
          {event.registrationOpen === true ? (
            <Text style={styles.body}>
              {event.spotsLeft === null ? 'Registration open' : `Registration open · ${event.spotsLeft} places left`}
            </Text>
          ) : null}
          {event.registrationOpen === false ? <Text style={styles.body}>Registration closed</Text> : null}
          <Text style={styles.meta}>
            NusaJejak · Checked {dateFormat.format(new Date(event.fetchedAt))}, {timeFormat.format(new Date(event.fetchedAt))} WITA
          </Text>
          {event.stale ? <Text style={styles.meta}>Saved schedule. Confirm with NusaJejak before travelling.</Text> : null}
          {event.url ? (
            <Pressable accessibilityRole="link" onPress={openPartner} style={styles.linkButton}>
              <Text style={styles.link}>View on NusaJejak</Text>
            </Pressable>
          ) : null}
          {linkError ? <Text accessibilityLiveRegion="polite" style={styles.body}>Could not open NusaJejak.</Text> : null}
        </>
      ) : (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {messages[visit.status]}
        </Text>
      )}
    </View>
  );
}

const messages = {
  loading: 'Checking the cultural activities schedule…',
  empty: 'No upcoming cultural activities are listed.',
  unavailable: 'The cultural activities schedule is temporarily unavailable.',
};

const styles = StyleSheet.create({
  section: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#B7BCAF', paddingTop: 15, marginTop: 23, gap: 5 },
  heading: { color: '#242A23', fontFamily: Platform.select({ android: 'serif', default: 'Georgia' }), fontSize: 25, lineHeight: 29, letterSpacing: -0.45, marginBottom: 3 },
  title: { color: '#242A23', fontSize: 15, fontWeight: '600', lineHeight: 21 },
  body: { color: '#596456', fontSize: 14, lineHeight: 21 },
  meta: { color: '#596456', fontSize: 12, lineHeight: 18 },
  linkButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  link: { color: '#2F493B', fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
});
