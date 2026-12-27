import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

// Secure storage exists only on phones. The web build is for testing in a browser.
const web = Platform.OS === 'web'
export const getItem = async (key: string) => (web ? localStorage.getItem(key) : SecureStore.getItemAsync(key))
export const setItem = async (key: string, value: string) => (web ? localStorage.setItem(key, value) : SecureStore.setItemAsync(key, value))
export const removeItem = async (key: string) => (web ? localStorage.removeItem(key) : SecureStore.deleteItemAsync(key))
