import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { createDestination } from '../lib/ApiService';
import { useSession } from '../lib/Session';
import { Button, colors, Field, Notice, Panel, VisitorScreen, visitorStyles } from './VisitorUI';

const empty = {
  slug: '', title: '', category: '', latitude: '', longitude: '',
  review: '', cost: '', access: '', etiquette: '',
};

export default function CurationScreen({ navigation }) {
  const { session } = useSession();
  const [form, setForm] = useState(empty);
  const [publishedSlug, setPublishedSlug] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function saveDestination() {
    const data = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug) || data.slug.length < 3 || data.slug.length > 80) {
      setError('Use a lowercase slug of 3 to 80 characters, such as jatiluwih or desa-penglipuran.');
      return;
    }
    if (Object.values(data).some((value) => !value) || !Number.isFinite(latitude) || !Number.isFinite(longitude)
      || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      setError('Complete every field and enter valid coordinates.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await createDestination({ ...data, latitude, longitude }, session.token);
      setPublishedSlug(data.slug);
      setMessage('Destination saved and published. It is now visible in Explore.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setForm(empty);
    setPublishedSlug('');
    setMessage('');
    setError('');
  }

  return (
    <VisitorScreen title="Destination curation" subtitle="Prepared by the Senandika Sunyi team" onBack={() => navigation.goBack()}>
      {session?.role !== 'curator' ? (
        <Panel icon="lock-closed-outline" title="Curator account required">
          <Text style={visitorStyles.body}>Sign in with a curator account to add destinations.</Text>
        </Panel>
      ) : (
        <View style={visitorStyles.form}>
          <Text style={visitorStyles.body}>Add or update a destination. Saved destinations are published immediately to Explore.</Text>
          <Field label="Slug" value={form.slug} onChangeText={(value) => update('slug', value)} autoCapitalize="none" autoCorrect={false} editable={!busy && !publishedSlug} />
          <Field label="Destination name" value={form.title} onChangeText={(value) => update('title', value)} editable={!busy && !publishedSlug} />
          <Field label="Category" value={form.category} onChangeText={(value) => update('category', value)} editable={!busy && !publishedSlug} />
          <View style={styles.coordinates}>
            <View style={styles.coordinate}><Field label="Latitude" value={form.latitude} onChangeText={(value) => update('latitude', value)} keyboardType="numbers-and-punctuation" editable={!busy && !publishedSlug} /></View>
            <View style={styles.coordinate}><Field label="Longitude" value={form.longitude} onChangeText={(value) => update('longitude', value)} keyboardType="numbers-and-punctuation" editable={!busy && !publishedSlug} /></View>
          </View>
          <Field label="Editorial review" value={form.review} onChangeText={(value) => update('review', value)} multiline style={styles.longField} editable={!busy && !publishedSlug} />
          <Field label="Cost" value={form.cost} onChangeText={(value) => update('cost', value)} multiline editable={!busy && !publishedSlug} />
          <Field label="Access" value={form.access} onChangeText={(value) => update('access', value)} multiline editable={!busy && !publishedSlug} />
          <Field label="Local etiquette" value={form.etiquette} onChangeText={(value) => update('etiquette', value)} multiline editable={!busy && !publishedSlug} />
          {!publishedSlug && <Button label="Save and publish" onPress={saveDestination} busy={busy} />}
          {!!message && <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text>}
          <Notice>{error}</Notice>
          {!!publishedSlug && (
            <View style={visitorStyles.stack}>
              <Button label="View destination" onPress={() => navigation.navigate('Destination', { slug: publishedSlug })} />
              <Button label="Add another destination" secondary onPress={resetForm} />
            </View>
          )}
        </View>
      )}
    </VisitorScreen>
  );
}

const styles = StyleSheet.create({
  coordinates: { flexDirection: 'row', gap: 12 },
  coordinate: { flex: 1 },
  longField: { minHeight: 110, textAlignVertical: 'top' },
  success: { color: colors.moss, fontSize: 14, lineHeight: 21 },
});
