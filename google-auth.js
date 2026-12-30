
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Capacitor } from '@capacitor/core';

export function isNativePlatform() {
  return Capacitor.isNativePlatform();
}

export async function getGoogleIdToken() {
  if (!Capacitor.isNativePlatform()) {
    throw new Error(
      'Login Google native hanya tersedia di Android/iOS.'
    );
  }

  const result = await FirebaseAuthentication.signInWithGoogle({
    skipNativeAuth: true
  });

  const idToken = result?.credential?.idToken;

  if (!idToken) {
    throw new Error('Google ID Token tidak ditemukan.');
  }

  return idToken;
}
