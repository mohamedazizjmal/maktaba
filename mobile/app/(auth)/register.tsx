import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator
} from 'react-native'
import { useRouter } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import api from '../../lib/api'
import { useAuthStore } from '../../store/authStore'

export default function RegisterScreen() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const [form, setForm] = useState({ email: '', username: '', password: '', full_name: '' })
  const [loading, setLoading] = useState(false)

  const handleRegister = async () => {
    if (!form.email || !form.username || !form.password) {
      Alert.alert('Error', 'Please fill in all required fields')
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/auth/register', form)
      await setAuth(res.data.user, res.data.access_token)
      router.replace('/(tabs)/home')
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <Stack.Screen options={{ headerShown: false }} />
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.logoContainer}>
        <Text style={styles.logoEmoji}>📚</Text>
        <Text style={styles.logoText}>Join Maktaba</Text>
        <Text style={styles.subtitle}>Start your reading journey</Text>
      </View>

      <View style={styles.form}>
        {[
          { label: 'Full Name', key: 'full_name', placeholder: 'John Doe', type: 'default' },
          { label: 'Username *', key: 'username', placeholder: 'johndoe', type: 'default' },
          { label: 'Email *', key: 'email', placeholder: 'you@example.com', type: 'email-address' },
          { label: 'Password *', key: 'password', placeholder: '••••••••', type: 'default' },
        ].map(field => (
          <View key={field.key}>
            <Text style={styles.label}>{field.label}</Text>
            <TextInput
              style={styles.input}
              value={(form as any)[field.key]}
              onChangeText={v => setForm({ ...form, [field.key]: v })}
              placeholder={field.placeholder}
              placeholderTextColor="#4B5563"
              keyboardType={field.type as any}
              autoCapitalize="none"
              secureTextEntry={field.key === 'password'}
            />
          </View>
        ))}

        <TouchableOpacity onPress={handleRegister} disabled={loading} style={styles.buttonWrapper}>
          <LinearGradient
            colors={['#6366F1', '#A855F7']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.button}
          >
            {loading
              ? <ActivityIndicator color="white" />
              : <Text style={styles.buttonText}>Create Account →</Text>
            }
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/(auth)/login')} style={styles.linkButton}>
          <Text style={styles.linkText}>
            Already have an account? <Text style={styles.linkHighlight}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0B1E' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logoEmoji: { fontSize: 56, marginBottom: 12 },
  logoText: { fontSize: 28, fontWeight: '800', color: 'white', marginBottom: 6 },
  subtitle: { fontSize: 15, color: '#9CA3AF' },
  form: { gap: 8 },
  label: { color: '#9CA3AF', fontSize: 13, fontWeight: '500', marginBottom: 4 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12, padding: 16, color: 'white', fontSize: 15,
    marginBottom: 8,
  },
  buttonWrapper: { marginTop: 8 },
  button: { borderRadius: 12, padding: 16, alignItems: 'center' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '700' },
  linkButton: { alignItems: 'center', marginTop: 16 },
  linkText: { color: '#6B7280', fontSize: 14 },
  linkHighlight: { color: '#818CF8', fontWeight: '600' },
})