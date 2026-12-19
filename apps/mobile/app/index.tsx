import React, { useEffect, useMemo, useState } from 'react';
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
  ClothingStyleGuide,
  ClothingTypeKey,
  DEFAULT_PERSONAL_SIZES,
  FamilyVaultClient,
  getClothingTypesForViewer,
  getStylesForViewer,
  PersonalClothingSizes,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';
import {
  loadAuthSessionFromMobileDb,
  loadOfflineSnapshotFromMobileDb,
  loadSecurityConfigFromMobileDb,
  MobileSecurityConfig,
  MobileSecurityMode,
  saveAuthSessionToMobileDb,
  saveSecurityConfigToMobileDb,
  saveSyncSnapshotToMobileDb
} from '../src/localDb';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4100';

function filterMobileSubcategories(
  subs: string[],
  activeGender: 'ALL' | 'MALE' | 'FEMALE' | 'OTHER'
): string[] {
  if (activeGender === 'ALL' || activeGender === 'OTHER') return subs;
  return subs.filter((sub) => {
    const low = sub.toLowerCase();
    if (activeGender === 'MALE') {
      return !/\b(saree|sarees|kurti|kurtis|anarkali|heel|heels|women's|girl|girls|bra|bras|camisole|camisoles|makeup|lipstick)\b/i.test(low);
    }
    if (activeGender === 'FEMALE') {
      return !/\b(men's|ramraj veshti|beard)\b/i.test(low);
    }
    return true;
  });
}

function getMobileCategoryMeta(
  cat: VaultCategory,
  activeGender: 'ALL' | 'MALE' | 'FEMALE' | 'OTHER'
) {
  if (activeGender === 'MALE') {
    if (cat.slug === 'apparel-style') return { emoji: '👔', name: "Men's Apparel & Style" };
    if (cat.slug === 'footwear-sneakers') return { emoji: '👞', name: "Men's Footwear" };
    if (cat.slug === 'beauty-grooming') return { emoji: '🧔', name: "Men's Grooming & Care" };
  }
  if (activeGender === 'FEMALE') {
    if (cat.slug === 'apparel-style') return { emoji: '👗', name: "Women's Apparel & Style" };
    if (cat.slug === 'footwear-sneakers') return { emoji: '👠', name: "Women's Footwear & Heels" };
    if (cat.slug === 'intimates-loungewear') return { emoji: '👙', name: "Women's Intimates" };
    if (cat.slug === 'beauty-grooming') return { emoji: '💄', name: 'Beauty & Skincare' };
    if (cat.slug === 'accessories-essentials') return { emoji: '👜', name: "Women's Bags & Jewelry" };
  }
  return { emoji: cat.emoji, name: cat.name };
}

export default function MobileVaultApp() {
  const [initializing, setInitializing] = useState(true);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [security, setSecurity] = useState<MobileSecurityConfig>({
    configured: false,
    mode: 'DEVICE_LOCK'
  });
  const [isUnlocked, setIsUnlocked] = useState(false);

  // Login / Registration form state
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = useState('admin');
  const [password, setPassword] = useState('Admin@123');
  const [regName, setRegName] = useState('');
  const [regAge, setRegAge] = useState('28');
  const [regGender, setRegGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [loading, setLoading] = useState(false);

  // Security setup / unlock PIN
  const [setupMode, setSetupMode] = useState<MobileSecurityMode>('BIOMETRIC');
  const [setupPin, setSetupPin] = useState('');
  const [unlockPinInput, setUnlockPinInput] = useState('');

  // Vault data & navigation
  const [categories, setCategories] = useState<VaultCategory[]>([]);
  const [items, setItems] = useState<VaultItem[]>([]);
  const [syncText, setSyncText] = useState('Local Encrypted DB');
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  // Clothing & Wardrobe state
  const [sizes, setSizes] = useState<PersonalClothingSizes>(DEFAULT_PERSONAL_SIZES);
  const [selectedClothingType, setSelectedClothingType] = useState<ClothingTypeKey | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<ClothingStyleGuide | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');

  useEffect(() => {
    void bootstrap();
  }, []);

  async function bootstrap() {
    try {
      const [savedSession, savedSecurity, snap] = await Promise.all([
        loadAuthSessionFromMobileDb(),
        loadSecurityConfigFromMobileDb(),
        loadOfflineSnapshotFromMobileDb()
      ]);
      if (snap.categories.length > 0) setCategories(snap.categories);
      if (snap.items.length > 0) setItems(snap.items);
      setSecurity(savedSecurity);
      if (savedSession) {
        setSession(savedSession);
        // Require security unlock if already configured
        setIsUnlocked(!savedSecurity.configured);
      }
    } finally {
      setInitializing(false);
    }
  }

  async function handleUserLogin() {
    setLoading(true);
    try {
      const client = new FamilyVaultClient(API_URL);
      const auth =
        authMode === 'LOGIN'
          ? await client.login({ email: email.trim(), password })
          : await client.register({
              name: regName.trim(),
              email: email.trim(),
              password,
              gender: regGender,
              age: Number(regAge) || 25
            });

      await saveAuthSessionToMobileDb(auth);
      setSession(auth);

      // Sync categories & items right after login
      await syncWithServer(auth);

      // After starting user login, prompt security setup if not configured yet
      const sec = await loadSecurityConfigFromMobileDb();
      setSecurity(sec);
      setIsUnlocked(!sec.configured ? false : false);
    } catch (err) {
      Alert.alert('Login Error', err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveSecurityOption() {
    if ((setupMode === 'PIN' || setupMode === 'DEVICE_LOCK') && setupPin.length !== 6) {
      Alert.alert('PIN Required', 'Please enter a 6-digit PIN for mobile unlock.');
      return;
    }
    if (setupMode === 'BIOMETRIC' || setupMode === 'DEVICE_LOCK') {
      const hasHw = await LocalAuthentication.hasHardwareAsync();
      if (hasHw) {
        const check = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Verify Fingerprint / Face ID to enable mobile unlock'
        });
        if (!check.success) {
          Alert.alert('Verification Cancelled', 'Biometric verification is required.');
          return;
        }
      }
    }

    const nextConfig: MobileSecurityConfig = {
      configured: true,
      mode: setupMode,
      pin: setupPin || '123456'
    };
    await saveSecurityConfigToMobileDb(nextConfig);
    setSecurity(nextConfig);
    setIsUnlocked(true);
    Alert.alert('Security Enabled', `Mobile unlock set to ${setupMode}.`);
  }

  async function handleUnlockWithBiometric() {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Personal & Family Vault',
      fallbackLabel: 'Use 6-Digit PIN'
    });
    if (res.success) {
      setIsUnlocked(true);
      if (session) void syncWithServer(session);
    } else {
      Alert.alert('Unlock Failed', 'Biometric authentication cancelled.');
    }
  }

  function handleUnlockWithPin() {
    if (unlockPinInput === (security.pin || '123456')) {
      setUnlockPinInput('');
      setIsUnlocked(true);
      if (session) void syncWithServer(session);
    } else {
      Alert.alert('Incorrect PIN', 'Please enter your 6-digit mobile PIN.');
    }
  }

  async function handleSignOut() {
    await saveAuthSessionToMobileDb(null);
    setSession(null);
    setIsUnlocked(false);
    setActiveCategoryId(null);
    setActiveSubcategory(null);
  }

  async function syncWithServer(activeSession: AuthSession) {
    try {
      const client = new FamilyVaultClient(API_URL, activeSession.token);
      const data = await client.syncPull();
      await saveSyncSnapshotToMobileDb(data);
      setCategories(data.categories);
      setItems(data.items);
      setSyncText('Synced with Web & API');
    } catch {
      setSyncText('Offline Encrypted DB');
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
    Alert.alert('Encrypted Proof Uploaded', `${att.fileName} saved & synced.`);
  }

  const isAdmin = session?.user.role === 'OWNER';
  const visibleCategories = useMemo(() => {
    if (!session) return [];
    return categories.filter((c) => {
      if (isAdmin) return true;
      return c.genderScope === 'ALL' || c.genderScope === session.user.gender;
    });
  }, [categories, session, isAdmin]);

  const activeCategory = useMemo(
    () => visibleCategories.find((c) => c.id === activeCategoryId) || null,
    [visibleCategories, activeCategoryId]
  );

  if (initializing) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#1d4ed8" />
      </SafeAreaView>
    );
  }

  // SCREEN 1: STARTING USER LOGIN / FIRST-TIME USER SETUP
  if (!session) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authWrap}>
          <View style={styles.card}>
            <Text style={styles.lockIcon}>🛡️</Text>
            <Text style={styles.title}>Personal & Family Vault</Text>
            <Text style={styles.subtitle}>Step 1: Sign in or create your profile</Text>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              <TouchableOpacity
                style={[styles.tabBtn, authMode === 'LOGIN' && styles.tabBtnActive]}
                onPress={() => setAuthMode('LOGIN')}
              >
                <Text style={authMode === 'LOGIN' ? styles.tabTextActive : styles.tabText}>
                  Sign In
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, authMode === 'REGISTER' && styles.tabBtnActive]}
                onPress={() => {
                  setAuthMode('REGISTER');
                  setEmail('');
                  setPassword('');
                }}
              >
                <Text style={authMode === 'REGISTER' ? styles.tabTextActive : styles.tabText}>
                  First-Time User
                </Text>
              </TouchableOpacity>
            </View>

            {authMode === 'REGISTER' && (
              <>
                <TextInput
                  style={styles.input}
                  value={regName}
                  onChangeText={setRegName}
                  placeholder="Full Name"
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={regAge}
                    onChangeText={setRegAge}
                    placeholder="Age"
                    keyboardType="number-pad"
                  />
                  <TouchableOpacity
                    style={[styles.tabBtn, regGender === 'MALE' && styles.tabBtnActive]}
                    onPress={() => setRegGender('MALE')}
                  >
                    <Text style={regGender === 'MALE' ? styles.tabTextActive : styles.tabText}>
                      👨 Male
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.tabBtn, regGender === 'FEMALE' && styles.tabBtnActive]}
                    onPress={() => setRegGender('FEMALE')}
                  >
                    <Text style={regGender === 'FEMALE' ? styles.tabTextActive : styles.tabText}>
                      👩 Female
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Username (admin) or Email"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleUserLogin()}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {authMode === 'LOGIN' ? 'Sign In & Continue' : 'Create Profile & Continue'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // SCREEN 2: MOBILE SET SECURITY OPTIONS (AFTER FIRST LOGIN)
  if (!security.configured) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authWrap}>
          <View style={styles.card}>
            <Text style={styles.lockIcon}>🔐</Text>
            <Text style={styles.title}>Set Mobile Unlock Security</Text>
            <Text style={styles.subtitle}>
              Choose how you want to unlock your encrypted mobile vault on this device
            </Text>

            {(['BIOMETRIC', 'PIN', 'DEVICE_LOCK'] as MobileSecurityMode[]).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[styles.secOption, setupMode === mode && styles.secOptionActive]}
                onPress={() => setSetupMode(mode)}
              >
                <Text style={styles.secOptionTitle}>
                  {mode === 'BIOMETRIC'
                    ? '👆 Fingerprint / Face ID Only'
                    : mode === 'PIN'
                    ? '🔢 6-Digit Master PIN Only'
                    : '🛡️ Device Biometric + 6-Digit PIN'}
                </Text>
              </TouchableOpacity>
            ))}

            {(setupMode === 'PIN' || setupMode === 'DEVICE_LOCK') && (
              <TextInput
                style={styles.input}
                value={setupPin}
                onChangeText={setSetupPin}
                placeholder="Set 6-Digit Unlock PIN"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={6}
              />
            )}

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => void handleSaveSecurityOption()}
            >
              <Text style={styles.primaryBtnText}>Save Security & Unlock Vault</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // SCREEN 3: MOBILE SECURITY UNLOCK SCREEN
  if (!isUnlocked) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authWrap}>
          <View style={styles.card}>
            <Text style={styles.lockIcon}>🔒</Text>
            <Text style={styles.title}>Vault Locked</Text>
            <Text style={styles.subtitle}>
              Welcome back, {session.user.name}. Unlock using your mobile security option.
            </Text>

            {(security.mode === 'BIOMETRIC' || security.mode === 'DEVICE_LOCK') && (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => void handleUnlockWithBiometric()}
              >
                <Text style={styles.primaryBtnText}>👆 Unlock with Fingerprint / Face ID</Text>
              </TouchableOpacity>
            )}

            {(security.mode === 'PIN' || security.mode === 'DEVICE_LOCK') && (
              <View style={{ marginTop: 14 }}>
                <TextInput
                  style={styles.input}
                  value={unlockPinInput}
                  onChangeText={setUnlockPinInput}
                  placeholder="Enter 6-Digit Mobile PIN"
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={6}
                />
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleUnlockWithPin}>
                  <Text style={styles.secondaryBtnText}>Unlock with PIN</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity style={{ marginTop: 18 }} onPress={() => void handleSignOut()}>
              <Text style={{ textAlign: 'center', color: '#b91c1c', fontWeight: '700', fontSize: 12 }}>
                Switch Account / Sign Out
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // SCREEN 4: UNLOCKED VAULT (3-LEVEL ICON GRID + HOME & BACK + CLOTHING & WARDROBE)
  const visibleClothingTypes = getClothingTypesForViewer(session.user.gender, isAdmin);
  const stylesForType = selectedClothingType
    ? getStylesForViewer(selectedClothingType, session.user.gender, isAdmin)
    : [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🛡️ Family Vault</Text>
          <Text style={styles.headerSub}>
            {session.user.name} • {syncText}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(activeCategory || activeSubcategory) && (
            <TouchableOpacity
              style={styles.pillBtn}
              onPress={() => {
                setActiveCategoryId(null);
                setActiveSubcategory(null);
                setSelectedClothingType(null);
                setSelectedStyle(null);
              }}
            >
              <Text style={styles.pillText}>🏠 Home</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.pillBtn}
            onPress={() => setSecurity({ ...security, configured: false })}
          >
            <Text style={styles.pillText}>🔐 Security</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pillBtn} onPress={() => setIsUnlocked(false)}>
            <Text style={styles.pillText}>🔒 Lock</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
        {/* LEVEL 1: CATEGORY ICON GRID (GENDER-ADAPTIVE) */}
        {!activeCategory && (
          <View style={styles.grid}>
            {visibleCategories.map((cat) => {
              const activeGender = isAdmin ? 'ALL' : session.user.gender || 'ALL';
              const meta = getMobileCategoryMeta(cat, activeGender);
              const visibleSubs = filterMobileSubcategories(cat.subcategories, activeGender);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.iconCard}
                  onPress={() => {
                    setActiveCategoryId(cat.id);
                    setActiveSubcategory(null);
                  }}
                >
                  <Text style={styles.iconEmoji}>{meta.emoji}</Text>
                  <Text style={styles.iconTitle}>{meta.name}</Text>
                  <Text style={styles.iconSub}>{visibleSubs.length} Sub-categories</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* LEVEL 2: SUB-CATEGORY ICON GRID */}
        {activeCategory && !activeSubcategory && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setActiveCategoryId(null)}
              >
                <Text style={styles.secondaryBtnText}>← Back</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.grid}>
              {filterMobileSubcategories(
                activeCategory.subcategories,
                isAdmin ? 'ALL' : session.user.gender || 'ALL'
              ).map((sub) => (
                <TouchableOpacity
                  key={sub}
                  style={styles.iconCard}
                  onPress={() => {
                    setActiveSubcategory(sub);
                    setSelectedClothingType(null);
                    setSelectedStyle(null);
                  }}
                >
                  <Text style={styles.iconTitle}>{sub}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* LEVEL 3: CLOTHING & WARDROBE OR STANDARD RECORDS */}
        {activeCategory && activeSubcategory && (
          <View style={{ gap: 12 }}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                if (selectedStyle) setSelectedStyle(null);
                else if (selectedClothingType) setSelectedClothingType(null);
                else setActiveSubcategory(null);
              }}
            >
              <Text style={styles.secondaryBtnText}>
                ← Back {selectedStyle ? 'to Styles' : selectedClothingType ? 'to Clothing Types' : `to ${activeCategory.name}`}
              </Text>
            </TouchableOpacity>

            {activeSubcategory.toLowerCase().includes('clothing') ||
            activeSubcategory.toLowerCase().includes('ramraj') ||
            activeSubcategory.toLowerCase().includes('quechua') ||
            activeSubcategory.toLowerCase().includes('domyos') ||
            activeSubcategory.toLowerCase().includes('activewear') ? (
              !selectedClothingType ? (
                <View style={styles.grid}>
                  {visibleClothingTypes.map((ct) => (
                    <TouchableOpacity
                      key={ct.key}
                      style={styles.iconCard}
                      onPress={() => setSelectedClothingType(ct.key)}
                    >
                      <Text style={styles.iconEmoji}>{ct.emoji}</Text>
                      <Text style={styles.iconTitle}>{ct.title}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : !selectedStyle ? (
                stylesForType.map((st) => {
                  const rec = st.computePersonalRecommendation(sizes);
                  return (
                    <TouchableOpacity
                      key={st.id}
                      style={styles.card}
                      onPress={() => setSelectedStyle(st)}
                    >
                      <Text style={styles.itemTitle}>
                        {st.emoji} {st.name}
                      </Text>
                      <Text style={styles.itemSub}>{st.tagline}</Text>
                      <Text style={{ color: '#065f46', fontWeight: '700', marginTop: 6, fontSize: 12 }}>
                        Your Size: {rec.recommendedSize}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <View style={styles.card}>
                  <Text style={styles.itemTitle}>
                    {selectedStyle.emoji} {selectedStyle.name}
                  </Text>
                  <Text style={{ color: '#1d4ed8', fontWeight: '700', marginTop: 6 }}>
                    {selectedStyle.computePersonalRecommendation(sizes).recommendedSize}
                  </Text>
                  <Text style={styles.itemNotes}>
                    {selectedStyle.computePersonalRecommendation(sizes).fitInstruction}
                  </Text>
                  <Text style={[styles.cardTitle, { marginTop: 10 }]}>Required Measurements:</Text>
                  {selectedStyle.requiredMeasurements.map((m) => (
                    <Text key={m} style={styles.itemNotes}>
                      • {m}
                    </Text>
                  ))}
                  <Text style={[styles.cardTitle, { marginTop: 10 }]}>Buying Guide:</Text>
                  <Text style={styles.itemNotes}>Online: {selectedStyle.buyingGuideOnline}</Text>
                  <Text style={styles.itemNotes}>Offline: {selectedStyle.buyingGuideOffline}</Text>
                </View>
              )
            ) : (
              items
                .filter((i) => i.categoryId === activeCategory.id && i.subcategory === activeSubcategory)
                .map((item) => (
                  <View key={item.id} style={styles.card}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={() => void handlePickAndUploadProof(item.id)}
                    >
                      <Text style={styles.secondaryBtnText}>
                        📎 Upload Proof (Image/PDF/Doc) • {item.attachments.length}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  container: { flex: 1, backgroundColor: '#f8fafc' },
  authWrap: { padding: 20, paddingTop: 48 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  lockIcon: { fontSize: 38, textAlign: 'center', marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center', color: '#0f172a' },
  subtitle: { fontSize: 12, textAlign: 'center', color: '#64748b', marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    marginBottom: 10,
    backgroundColor: '#fff'
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center'
  },
  tabBtnActive: { backgroundColor: '#1d4ed8' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  tabTextActive: { fontSize: 12, fontWeight: '700', color: '#fff' },
  secOption: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginBottom: 10,
    backgroundColor: '#f8fafc'
  },
  secOptionActive: { borderColor: '#1d4ed8', backgroundColor: '#eff6ff' },
  secOptionTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  primaryBtn: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center'
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  secondaryBtn: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center'
  },
  secondaryBtnText: { color: '#1e293b', fontWeight: '700', fontSize: 12 },
  header: {
    backgroundColor: '#0f172a',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  headerTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  headerSub: { color: '#94a3b8', fontSize: 11 },
  pillBtn: { backgroundColor: '#1e40af', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999 },
  pillText: { color: '#fff', fontWeight: '700', fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    gap: 6
  },
  iconEmoji: { fontSize: 30 },
  iconTitle: { fontSize: 13, fontWeight: '800', textAlign: 'center', color: '#0f172a' },
  iconSub: { fontSize: 11, color: '#64748b' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  itemSub: { fontSize: 11, fontWeight: '600', color: '#1d4ed8', marginTop: 2 },
  itemTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  itemNotes: { fontSize: 12, color: '#475569', marginTop: 4 }
});
