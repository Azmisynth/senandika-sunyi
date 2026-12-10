import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { issueRecoveryCode, registerVisitor, resetPassword } from '../lib/ApiService';
import { useSession } from '../lib/Session';
import { Button, Field, Notice, Panel, VisitorScreen, visitorStyles } from './VisitorUI';

const titles = {
  login: 'Sign in',
  register: 'Create account',
  reset: 'Reset password',
  recovery: 'Replace recovery code',
};

export default function SignInScreen({ navigation, route }) {
  const { session, signIn } = useSession();
  const [mode, setMode] = useState(route?.params?.mode ?? 'login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newCode, setNewCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const needsNewPassword = mode === 'register' || mode === 'reset';

  function close() {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Dashboard');
  }

  function switchMode(next) {
    setMode(next);
    setPassword('');
    setConfirmation('');
    setRecoveryCode('');
    setNewCode('');
    setError('');
  }

  function goBack() {
    if (submitting.current || newCode) return;
    if (mode === 'login' || mode === 'recovery') close();
    else switchMode('login');
  }

  async function submit() {
    if (submitting.current) return;
    const name = username.trim();
    if ((mode !== 'recovery' && name.length < 3) || !password) {
      setError(mode === 'recovery' ? 'Enter your current password.' : 'Enter your username and password.');
      return;
    }
    if (mode === 'register' && !/^[A-Za-z0-9_.-]+$/.test(name)) {
      setError('Use letters, numbers, dots, underscores, or hyphens for your username.');
      return;
    }
    if (needsNewPassword && (password.length < 12 || password !== confirmation)) {
      setError(password.length < 12
        ? 'Choose a password with at least 12 characters.'
        : 'The passwords do not match.');
      return;
    }
    if (mode === 'reset' && !/^[A-Za-z0-9_-]{32}$/.test(recoveryCode.trim())) {
      setError('Enter your 32-character recovery code.');
      return;
    }
    if (mode === 'recovery' && !session?.token) {
      setError('Sign in again to replace your recovery code.');
      return;
    }

    submitting.current = true;
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(name, password);
        if (navigation.isFocused()) close();
        return;
      }

      let result;
      if (mode === 'register') result = await registerVisitor(name, password);
      if (mode === 'reset') result = await resetPassword(name, recoveryCode.trim(), password);
      if (mode === 'recovery') result = await issueRecoveryCode(password, session.token);
      if (!result?.recovery_code) throw new Error('A recovery code was not returned.');
      setPassword('');
      setConfirmation('');
      setRecoveryCode('');
      setNewCode(result.recovery_code);
    } catch (failure) {
      setError(failure.message || 'The request could not be completed.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (newCode) {
    return (
      <VisitorScreen title={mode === 'reset' ? 'Password updated' : 'Save your recovery code'}>
        <Panel icon="key-outline" title="Your recovery code">
          <Text selectable style={visitorStyles.itemTitle}>{newCode}</Text>
          <Text style={visitorStyles.body}>
            Save this code somewhere private. It is shown once and can reset your password one time.
          </Text>
          <Button
            label={mode === 'recovery' ? 'I saved it' : 'I saved it. Continue to sign in'}
            onPress={() => { if (mode === 'recovery') close(); else switchMode('login'); }}
          />
        </Panel>
      </VisitorScreen>
    );
  }

  return (
    <VisitorScreen title={titles[mode]} onBack={goBack}>
      <View style={visitorStyles.form}>
        {mode !== 'recovery' && (
          <Field label="Username" value={username} onChangeText={setUsername}
            autoCapitalize="none" autoCorrect={false} autoComplete="username"
            maxLength={64} editable={!busy} />
        )}
        {mode === 'reset' && (
          <Field label="Recovery code" value={recoveryCode} onChangeText={setRecoveryCode}
            hint="Use the code you saved when you set up your account."
            autoCapitalize="none" autoCorrect={false} editable={!busy} />
        )}
        <Field label={needsNewPassword ? 'New password' : 'Password'} value={password}
          onChangeText={setPassword} secureTextEntry
          autoComplete={needsNewPassword ? 'new-password' : 'current-password'}
          hint={needsNewPassword ? 'Use at least 12 characters.' : undefined}
          maxLength={128} editable={!busy} />
        {needsNewPassword && (
          <Field label="Confirm password" value={confirmation} onChangeText={setConfirmation}
            secureTextEntry autoComplete="new-password" maxLength={128} editable={!busy} />
        )}
        <Notice>{error}</Notice>
        <Button label={titles[mode]} busy={busy} onPress={submit} />
        {mode === 'login' && (
          <>
            <Button label="Create account" onPress={() => switchMode('register')} disabled={busy} secondary />
            <Button label="Forgot password?" onPress={() => switchMode('reset')} disabled={busy} secondary />
          </>
        )}
        {(mode === 'register' || mode === 'reset') && (
          <Button label="Back to sign in" onPress={() => switchMode('login')} disabled={busy} secondary />
        )}
      </View>
    </VisitorScreen>
  );
}
