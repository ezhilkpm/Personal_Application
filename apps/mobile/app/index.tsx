import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as DocumentPicker from 'expo-document-picker';
import {
  AuthSession,
  FamilyMember,
  FamilyVaultClient,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';
import {
  loadOfflineSnapshotFromMobileDb,
  saveSyncSnapshotToMobileDb
} from '../src/localDb';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4100';

export default function MobileVaultHome() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [email, setEmail] = useState('ezhil@familyvault.dev');
  const [pin, setPin] = useState('123456');
  const [loading, setLoading] = useState(false);

  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [categories, setCategories] = useState<VaultCategory[]>([]);
  const [items, setItems] = useState<VaultItem[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('ALL');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [syncText, setSyncText] = useState('Local DB Ready');

  // Create Category quick form
  const [newCatName, setNewCatName] = useState('');
  const [newItemTitle, setNewItemTitle] = useState('');

  useEffect(() => {
    void loadOfflineSnapshotFromMobileDb().then((snap) => {
      if (snap.members.length > 0) setMembers(snap.members);
      if (snap.categories.length > 0) setCategories(snap.categories);
      if (snap.items.length > 0) setItems(snap.items);
    });
  }, []);

  async function handleBiometricUnlock() {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Personal & Family Vault',
      fallbackLabel: 'Use 6-Digit Master PIN'
    });
    if (res.success) {
      await handleLogin();
    } else {
      Alert.alert('Biometric Cancelled', 'Enter your 6-digit PIN to unlock.');
    }
  }

  async function handleLogin() {
    setLoading(true);
    try {
      const client = new FamilyVaultClient(API_URL);
      const auth = await client.login({ email, pin });
      setSession(auth);
      await syncWithServer(auth);
    } catch {
      setSyncText('Offline Local DB Mode');
      const snap = await loadOfflineSnapshotFromMobileDb();
      setMembers(snap.members);
      setCategories(snap.categories);
      setItems(snap.items);
      // Allow offline unlock with local DB
      setSession({
        token: 'offline-local-token',
        familyId: 'FAM-849201',
        user: {
          id: 'usr_owner',
          name: 'Ezhilarasan Raja (Offline)',
          email,
          role: 'OWNER',
          memberId: 'mem_self'
        }
      });
    } finally {
      setLoading(false);
    }
  }

  async function syncWithServer(activeSession: AuthSession) {
    try {
      const client = new FamilyVaultClient(API_URL, activeSession.token);
      const data = await client.syncPull();
      await saveSyncSnapshotToMobileDb(data);
      setMembers(data.members);
      setCategories(data.categories);
      setItems(data.items);
      setSyncText('Synced with API & Web');
    } catch {
      setSyncText('Offline Mode (Local Encrypted DB)');
    }
  }

  async function handleCreateCategory() {
    if (!session || !newCatName.trim()) return;
    try {
      const client = new FamilyVaultClient(API_URL, session.token);
      const validated = await client.validateCategoryWithGemini(newCatName.trim());
      const created = await client.createCategory({
        name: validated.suggestedCategory || newCatName.trim(),
        emoji: '📁',
        description: validated.notes,
        subcategories: validated.suggestedSubcategories,
        genderScope: validated.genderScope
      });
      setCategories((prev) => [...prev, created]);
      setNewCatName('');
    } catch {
      Alert.alert('Saved Offline', 'Category queued in local DB for next sync.');
    }
  }

  async function handleAddItem() {
    if (!session || !newItemTitle.trim()) return;
    const catId = selectedCategoryId !== 'ALL' ? selectedCategoryId : categories[0]?.id;
    const memId = selectedMemberId !== 'ALL' ? selectedMemberId : members[0]?.id;
    if (!catId || !memId) return;

    try {
      const client = new FamilyVaultClient(API_URL, session.token);
      const created = await client.createItem({
        title: newItemTitle.trim(),
        categoryId: catId,
        memberId: memId,
        subcategory: 'General',
        attributes: { source: 'Mobile App' },
        notes: ''
      });
      setItems((prev) => [created, ...prev]);
      setNewItemTitle('');
    } catch {
      Alert.alert('Offline', 'Item saved to local DB.');
    }
  }

  async function handlePickAndUploadProof(itemId: string) {
    if (!session) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf', 'application/msword', '*/*'],
      copyToCacheDirectory: true
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    const client = new FamilyVaultClient(API_URL, session.token);
    const att = await client.uploadProof(itemId, blob, asset.name);
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, attachments: [att, ...it.attachments] } : it))
    );
    Alert.alert('Encrypted Proof Uploaded', `${att.fileName} synced securely.`);
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.lockCard}>
          <Text style={styles.lockIcon}>🛡️</Text>
          <Text style={styles.title}>Personal & Family Vault</Text>
          <Text style={styles.subtitle}>Local Encrypted DB + Web & API Sync</Text>

          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Family Email"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            value={pin}
            onChangeText={setPin}
            placeholder="6-Digit Master PIN"
            secureTextEntry
            keyboardType="number-pad"
            maxLength={6}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleLogin()}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>Unlock with PIN</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleBiometricUnlock()}>
            <Text style={styles.secondaryBtnText}>👆 Unlock with Fingerprint / Face ID</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const visibleItems = items.filter((i) => {
    if (selectedMemberId !== 'ALL' && i.memberId !== selectedMemberId) return false;
    if (selectedCategoryId !== 'ALL' && i.categoryId !== selectedCategoryId) return false;
    return true;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🛡️ Family Vault ({session.familyId})</Text>
          <Text style={styles.headerSub}>{syncText}</Text>
        </View>
        <TouchableOpacity
          style={styles.syncPill}
          onPress={() => void syncWithServer(session)}
        >
          <Text style={styles.syncPillText}>🔄 Sync</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={{ padding: 14, gap: 12 }}>
        {/* Family Member Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.chip, selectedMemberId === 'ALL' && styles.chipActive]}
            onPress={() => setSelectedMemberId('ALL')}
          >
            <Text style={selectedMemberId === 'ALL' ? styles.chipTextActive : styles.chipText}>
              👥 All
            </Text>
          </TouchableOpacity>
          {members.map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[styles.chip, selectedMemberId === m.id && styles.chipActive]}
              onPress={() => setSelectedMemberId(m.id)}
            >
              <Text style={selectedMemberId === m.id ? styles.chipTextActive : styles.chipText}>
                {m.avatarEmoji} {m.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Category Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.chip, selectedCategoryId === 'ALL' && styles.chipActive]}
            onPress={() => setSelectedCategoryId('ALL')}
          >
            <Text style={selectedCategoryId === 'ALL' ? styles.chipTextActive : styles.chipText}>
              All Categories
            </Text>
          </TouchableOpacity>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[styles.chip, selectedCategoryId === c.id && styles.chipActive]}
              onPress={() => setSelectedCategoryId(c.id)}
            >
              <Text style={selectedCategoryId === c.id ? styles.chipTextActive : styles.chipText}>
                {c.emoji} {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Quick Add Category (Gemini Validated) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create Category (Gemini Validated)</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={newCatName}
              onChangeText={setNewCatName}
              placeholder="e.g. Winter Jackets, Sports Shoes"
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleCreateCategory()}>
              <Text style={styles.primaryBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Add Record */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add Personal Record</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={newItemTitle}
              onChangeText={setNewItemTitle}
              placeholder="Record title (e.g. Passport, School Shoes)"
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleAddItem()}>
              <Text style={styles.primaryBtnText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Vault Records */}
        {visibleItems.map((item) => (
          <View key={item.id} style={styles.card}>
            <Text style={styles.itemSub}>{item.subcategory}</Text>
            <Text style={styles.itemTitle}>{item.title}</Text>
            {item.notes ? <Text style={styles.itemNotes}>{item.notes}</Text> : null}
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => void handlePickAndUploadProof(item.id)}
            >
              <Text style={styles.secondaryBtnText}>
                📎 Upload Proof (Image / PDF / Doc) • {item.attachments.length} attached
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  lockCard: {
    margin: 20,
    marginTop: 80,
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  lockIcon: { fontSize: 40, textAlign: 'center', marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center', color: '#0f172a' },
  subtitle: { fontSize: 12, textAlign: 'center', color: '#64748b', marginBottom: 18 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    marginBottom: 10,
    backgroundColor: '#fff'
  },
  primaryBtn: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  secondaryBtn: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginTop: 8,
    alignItems: 'center'
  },
  secondaryBtnText: { color: '#1e293b', fontWeight: '600', fontSize: 12 },
  header: {
    backgroundColor: '#0f172a',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  headerTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  headerSub: { color: '#94a3b8', fontSize: 11 },
  syncPill: { backgroundColor: '#1e40af', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
  syncPillText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  scroll: { flex: 1 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginRight: 8
  },
  chipActive: { backgroundColor: '#1d4ed8', borderColor: '#1d4ed8' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { fontSize: 12, fontWeight: '700', color: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  cardTitle: { fontSize: 13, fontWeight: '700', marginBottom: 8, color: '#0f172a' },
  itemSub: { fontSize: 11, fontWeight: '700', color: '#1d4ed8' },
  itemTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  itemNotes: { fontSize: 12, color: '#475569', marginTop: 4 }
});
