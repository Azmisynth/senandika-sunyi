import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { createDestination, verifyDestination } from '../lib/ApiService';
import { useSession } from '../lib/Session';
import { Button, colors, Field, Notice, Panel, VisitorScreen, visitorStyles } from './VisitorUI';

const empty = {
  slug: '', title: '', category: '', latitude: '', longitude: '',
  review: '', cost: '', access: '', etiquette: '',
};

export default function CurationScreen({ navigation }) {
  const { session } = useSession();
  const [form, setForm] = useState(empty);
  const [draftSlug, setDraftSlug] = useState('');
  const [existingSlug, setExistingSlug] = useState('');
  const [checkedOn, setCheckedOn] = useState('');
  const [fieldNotes, setFieldNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function saveDraft() {
    const data = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug) || data.slug.length > 80) {
      setError('Use a lowercase slug such as jatiluwih or desa-penglipuran.');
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
      setDraftSlug(data.slug);
      setMessage('Draft saved. Add field verification below before the reviewer publishes it.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveVerification() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn) || !fieldNotes.trim()) {
      setError('Enter the visit date as YYYY-MM-DD and add field notes.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await verifyDestination(draftSlug, { checked_on: checkedOn, field_notes: fieldNotes.trim() }, session.token);
      setMessage('Verification saved. The reviewer can now check and publish this draft in Swagger.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <VisitorScreen title="Destination curation" subtitle="Prepared by the Senandika Sunyi team" onBack={() => navigation.goBack()}>
      {session?.role !== 'curator' ? (
        <Panel icon="lock-closed-outline" title="Curator account required">
          <Text style={visitorStyles.body}>Sign in with a curator account to add destinations.</Text>
        </Panel>
      ) : (
        <View style={visitorStyles.form}>
          <Text style={visitorStyles.body}>Record a destination as a draft. A separate reviewer approves its publication.</Text>
          <Field label="Slug" value={form.slug} onChangeText={(value) => update('slug', value)} autoCapitalize="none" autoCorrect={false} editable={!busy && !draftSlug} />
          <Field label="Destination name" value={form.title} onChangeText={(value) => update('title', value)} editable={!busy && !draftSlug} />
          <Field label="Category" value={form.category} onChangeText={(value) => update('category', value)} editable={!busy && !draftSlug} />
          <View style={styles.coordinates}>
            <View style={styles.coordinate}><Field label="Latitude" value={form.latitude} onChangeText={(value) => update('latitude', value)} keyboardType="numbers-and-punctuation" editable={!busy && !draftSlug} /></View>
            <View style={styles.coordinate}><Field label="Longitude" value={form.longitude} onChangeText={(value) => update('longitude', value)} keyboardType="numbers-and-punctuation" editable={!busy && !draftSlug} /></View>
          </View>
          <Field label="Editorial review" value={form.review} onChangeText={(value) => update('review', value)} multiline style={styles.longField} editable={!busy && !draftSlug} />
          <Field label="Cost" value={form.cost} onChangeText={(value) => update('cost', value)} multiline editable={!busy && !draftSlug} />
          <Field label="Access" value={form.access} onChangeText={(value) => update('access', value)} multiline editable={!busy && !draftSlug} />
          <Field label="Local etiquette" value={form.etiquette} onChangeText={(value) => update('etiquette', value)} multiline editable={!busy && !draftSlug} />
          {!draftSlug && <Button label="Save draft" onPress={saveDraft} busy={busy} />}
          {!draftSlug && (
            <Panel icon="document-text-outline" title="Continue a saved draft">
              <Text style={visitorStyles.note}>If the draft was already saved, enter its slug to record field verification.</Text>
              <Field label="Saved draft slug" value={existingSlug} onChangeText={setExistingSlug} autoCapitalize="none" autoCorrect={false} />
              <Button label="Continue to verification" secondary disabled={!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(existingSlug.trim())}
                onPress={() => { setDraftSlug(existingSlug.trim()); setError(''); setMessage(''); }} />
            </Panel>
          )}
          {!!draftSlug && (
            <Panel icon="checkmark-circle-outline" title={`Verify ${draftSlug}`}>
              <Field label="Field visit date" hint="YYYY-MM-DD" value={checkedOn} onChangeText={setCheckedOn} editable={!busy} />
              <Field label="Field notes" value={fieldNotes} onChangeText={setFieldNotes} multiline style={styles.longField} editable={!busy} />
              <Button label="Save verification" onPress={saveVerification} busy={busy} />
            </Panel>
          )}
          {!!message && <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text>}
          <Notice>{error}</Notice>
          {!!draftSlug && <Button label="Add another destination" secondary onPress={() => { setForm(empty); setDraftSlug(''); setExistingSlug(''); setCheckedOn(''); setFieldNotes(''); setMessage(''); setError(''); }} />}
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
