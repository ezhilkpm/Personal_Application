'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthSession,
  BrandOfferNotification,
  DEFAULT_PERSONAL_SIZES,
  FamilyMember,
  MemberMeasurements,
  TrackedBrand,
  VaultCategory,
  VaultItem
} from '@family-vault/shared';
import BrandsOffersModal from '../components/BrandsOffersModal';
import ClothingWardrobeView from '../components/ClothingWardrobeView';
import FootwearView from '../components/FootwearView';
import ProfileFamilyModal, {
  MeasurementFields,
  defaultMeasurementsForGender,
  getInitials
} from '../components/ProfileFamilyModal';
import WomensIntimatesView from '../components/WomensIntimatesView';
import {
  clearPendingQueues,
  createClient,
  getApiBaseUrl,
  loadOfflineCache,
  loadStoredSession,
  saveOfflineCache,
  saveStoredSession
} from '../lib/offlineSync';

function splitEmojiAndTitle(label: string): { icon: string; title: string } {
  const trimmed = label.trim();
  const firstSpace = trimmed.indexOf(' ');
  if (firstSpace > 0 && firstSpace <= 4) {
    return {
      icon: trimmed.slice(0, firstSpace),
      title: trimmed.slice(firstSpace + 1).trim()
    };
  }
  return { icon: '✨', title: trimmed };
}

function filterSubcategoriesForGender(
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

function getGenderAdaptiveCategoryMeta(
  cat: VaultCategory,
  activeGender: 'ALL' | 'MALE' | 'FEMALE' | 'OTHER'
): { emoji: string; name: string; description: string } {
  if (activeGender === 'MALE') {
    if (cat.slug === 'apparel-style') {
      return {
        emoji: '👔',
        name: "Men's Apparel & Style",
        description: 'Shirts, Jeans, Trousers, Ramraj Veshti, Hoodies & Activewear'
      };
    }
    if (cat.slug === 'footwear-sneakers') {
      return {
        emoji: '👞',
        name: "Men's Footwear & Sneakers",
        description: 'Formal Oxfords, Sneakers, Running Shoes, Sandals & School Shoes'
      };
    }
    if (cat.slug === 'intimates-loungewear') {
      return {
        emoji: '🩲',
        name: "Men's Innerwear & Loungewear",
        description: 'Jockey Briefs, Trunks, Boxers, Vests, Thermals & Sleepwear'
      };
    }
    if (cat.slug === 'beauty-grooming') {
      return {
        emoji: '🧔',
        name: "Men's Grooming & Care",
        description: 'Beard & Trimmer Care, Skincare, Haircare & Fragrances'
      };
    }
    if (cat.slug === 'accessories-essentials') {
      return {
        emoji: '⌚',
        name: "Men's Accessories & Essentials",
        description: 'Watches, Leather Belts, Wallets, Sunglasses & Backpacks'
      };
    }
  }

  if (activeGender === 'FEMALE') {
    if (cat.slug === 'apparel-style') {
      return {
        emoji: '👗',
        name: "Women's Apparel & Style",
        description: 'Sarees, Kurtis, Anarkali, Jeans, Hoodies & Activewear'
      };
    }
    if (cat.slug === 'footwear-sneakers') {
      return {
        emoji: '👠',
        name: "Women's Footwear & Heels",
        description: 'Heels, Wedges, Ballerinas, Juttis, Sneakers & Sandals'
      };
    }
    if (cat.slug === 'intimates-loungewear') {
      return {
        emoji: '👙',
        name: "Women's Intimates & Loungewear",
        description: 'Jockey Bras, Camisoles, Slips, Cotton Pyjamas & Nightwear'
      };
    }
    if (cat.slug === 'beauty-grooming') {
      return {
        emoji: '💄',
        name: 'Beauty, Makeup & Skincare',
        description: 'Zudio & Trends Skincare, Makeup, Haircare & Fragrances'
      };
    }
    if (cat.slug === 'accessories-essentials') {
      return {
        emoji: '👜',
        name: "Women's Bags & Jewelry",
        description: 'Handbags, Clutches, Jewelry, Sunglasses & Watches'
      };
    }
  }

  return { emoji: cat.emoji, name: cat.name, description: cat.description };
}

function getSubcategoryVisualGuide(
  categorySlug: string,
  subcategory: string
): { image: string; brands: string; sizeTip: string; buyingGuide: string } | null {
  const low = subcategory.toLowerCase();
  if (low.includes('pyjama') || low.includes('nightwear')) {
    return {
      image: '/images/styles/pyjama-lounge.jpg',
      brands: 'Jockey, Zudio, Pantaloons, Amazon Brand',
      sizeTip: 'Choose 100% combed cotton or cotton-modal with soft elasticated drawstring waist (S=28-30, M=32-34, L=36-38).',
      buyingGuide: 'Check inseam length & pocket depth; pre-shrunk combed cotton prevents shrinkage after first wash.'
    };
  }
  if (low.includes('kids') && (low.includes('innerwear') || low.includes('vest'))) {
    return {
      image: '/images/styles/kids-innerwear.jpg',
      brands: 'Jockey Junior, VIP, Rupa, Amazon',
      sizeTip: 'Kids sizes by age & chest cm: 55cm (4-5 yrs), 60cm (6-7 yrs), 65cm (8-9 yrs), 70cm (10-11 yrs), 75cm (12-13 yrs).',
      buyingGuide: 'Pick 100% super-combed cotton with soft fabric-covered waistband to prevent skin marks during school sports.'
    };
  }
  if (low.includes('brief') || low.includes('trunk')) {
    return {
      image: '/images/styles/mens-briefs.svg',
      brands: 'Jockey, Van Heusen, Damensch, XYXX, Amazon',
      sizeTip: 'Men/Unisex waist sizing: S (28-30"), M (32-34"), L (36-38"), XL (40-42").',
      buyingGuide: 'Look for tagless labels, breathable micromodal or combed cotton, and anti-roll waistbands.'
    };
  }
  if (low.includes('boxer')) {
    return {
      image: '/images/styles/mens-boxers.svg',
      brands: 'Jockey, Zudio, Marks & Spencer, Damensch, Amazon',
      sizeTip: 'Waist sizing: S (28-30"), M (32-34"), L (36-38"), XL (40-42").',
      buyingGuide: 'Pick 100% woven cotton or soft jersey boxers with concealed button fly and side pockets.'
    };
  }
  if (low.includes('vest') || low.includes('thermal')) {
    return {
      image: '/images/styles/mens-thermals.svg',
      brands: 'Jockey, Lux Cozi, Rupa, Van Heusen, Decathlon',
      sizeTip: 'Chest sizing: S (80-85cm), M (90-95cm), L (100-105cm), XL (110cm).',
      buyingGuide: 'Choose 100% combed cotton vests for summer and cotton-fleece thermals for winter.'
    };
  }
  if (categorySlug === 'footwear-sneakers' || low.includes('shoe') || low.includes('sneaker') || low.includes('sandal') || low.includes('heel') || low.includes('jutti')) {
    const footImg = low.includes('heel') || low.includes('wedge') || low.includes('ballerina')
      ? '/images/styles/womens-heels.svg'
      : low.includes('jutti') || low.includes('kolhapuri')
      ? '/images/styles/ethnic-juttis.svg'
      : low.includes('running') || low.includes('sport')
      ? '/images/styles/running-shoes.svg'
      : low.includes('flip') || low.includes('slide') || low.includes('sandal')
      ? '/images/styles/slides-sandals.jpg'
      : '/images/styles/footwear-sample.jpg';
    return {
      image: footImg,
      brands: 'Bata, Zudio, Reliance Trends, Skechers, Metro, Decathlon, Amazon',
      sizeTip: 'Measure foot length in cm (heel to longest toe) and leave 0.8–1.0 cm toe clearance (e.g. 26.5 cm = UK 8 / EU 42).',
      buyingGuide: 'Try shoes in the evening when feet are slightly expanded; check arch support and flexible forefoot.'
    };
  }
  if (categorySlug === 'beauty-grooming' || low.includes('skincare') || low.includes('makeup') || low.includes('haircare') || low.includes('fragrance') || low.includes('beard')) {
    const beautyImg = low.includes('makeup') || low.includes('lipstick')
      ? '/images/styles/beauty-makeup.svg'
      : low.includes('hair')
      ? '/images/styles/beauty-haircare.svg'
      : low.includes('fragrance') || low.includes('perfume')
      ? '/images/styles/beauty-fragrance.svg'
      : low.includes('beard') || low.includes('shav') || low.includes('trimmer')
      ? '/images/styles/beauty-beard.svg'
      : '/images/styles/beauty-grooming.jpg';
    return {
      image: beautyImg,
      brands: 'Zudio Beauty, Minimalist, Loreal, Nivea, Beardo, Amazon',
      sizeTip: 'Record exact shade code (e.g. Warm Ivory / Matte 04), skin type (Oily/Dry/Combination), and batch expiry date.',
      buyingGuide: 'Always check PA++/SPF rating for sunscreens and patch-test new serums or fragrances.'
    };
  }
  if (categorySlug === 'accessories-essentials' || low.includes('watch') || low.includes('sunglass') || low.includes('eyewear') || low.includes('bag') || low.includes('wallet') || low.includes('belt') || low.includes('tie') || low.includes('jewelry')) {
    const accImg = low.includes('watch')
      ? '/images/styles/acc-watches.svg'
      : low.includes('sunglass') || low.includes('eyewear')
      ? '/images/styles/acc-sunglasses.svg'
      : low.includes('bag') || low.includes('backpack') || low.includes('wallet') || low.includes('clutch')
      ? '/images/styles/acc-bags.svg'
      : low.includes('belt') || low.includes('tie') || low.includes('cap') || low.includes('scarf')
      ? '/images/styles/acc-belts-ties.svg'
      : low.includes('jewelry') || low.includes('jewel')
      ? '/images/styles/acc-jewelry.svg'
      : '/images/styles/accessories-sample.jpg';
    return {
      image: accImg,
      brands: 'Titan, Fastrack, Pantaloons, Zudio, Wildcraft, Amazon',
      sizeTip: 'Watches: 38–42mm dial for medium wrists. Belts: buy 2" larger than trouser waist (e.g. 32" waist -> 34" belt).',
      buyingGuide: 'Check UV400 polarized lens rating on sunglasses and genuine/full-grain leather stitching on belts & wallets.'
    };
  }
  if (low.includes('saree') || low.includes('kurti') || low.includes('anarkali') || low.includes('winter') || low.includes('uniform')) {
    return {
      image: low.includes('saree')
        ? '/images/styles/womens-saree.jpg'
        : low.includes('kurti') || low.includes('anarkali')
        ? '/images/styles/kurti-palazzo.jpg'
        : low.includes('winter')
        ? '/images/styles/decathlon-trek.jpg'
        : '/images/styles/mens-oxford-shirt.jpg',
      brands: 'Reliance Trends, Zudio, Pantaloons, Ramraj, Amazon',
      sizeTip: 'Check chest/bust, waist, and sleeve/hem length in inches before purchasing.',
      buyingGuide: 'Prefer breathable cotton linings and pre-shrunk fabrics for everyday comfort.'
    };
  }
  if (categorySlug === 'decathlon-sports') {
    return {
      image: '/images/styles/decathlon-trek.jpg',
      brands: 'Decathlon (Quechua, Kiprun, Domyos, Nabaiji, Rockrider, Artengo)',
      sizeTip: 'Decathlon EU sizing runs slightly snug—check cm/inch chest & waist chart or size up 1 for winter layering.',
      buyingGuide: 'Test waterproof mm rating (2000mm–5000mm+) for rain gear and stretch mobility for gym/running gear.'
    };
  }
  return null;
}

export default function FamilyVaultModernPortal() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regAge, setRegAge] = useState('28');
  const [regGender, setRegGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [regMeasurements, setRegMeasurements] = useState<MemberMeasurements>(() =>
    defaultMeasurementsForGender('MALE', 28)
  );
  const [adminGenderView, setAdminGenderView] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');
  const [mobileAppModalOpen, setMobileAppModalOpen] = useState(false);
  const [authError, setAuthError] = useState('');

  const [isOnline, setIsOnline] = useState(true);
  const [syncText, setSyncText] = useState('Synced');
  const [categories, setCategories] = useState<VaultCategory[]>([]);
  const [items, setItems] = useState<VaultItem[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<string>('');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [brands, setBrands] = useState<TrackedBrand[]>([]);
  const [brandOffers, setBrandOffers] = useState<BrandOfferNotification[]>([]);
  const [brandsModalOpen, setBrandsModalOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [usefulSummary, setUsefulSummary] = useState<{
    quickSizeCard: string;
    highlights: string[];
    missingEssentials: Array<{
      title: string;
      categorySlug: string;
      subcategory: string;
      reason: string;
    }>;
    source: 'GEMINI_AI' | 'LOCAL_SMART';
  } | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  // 3-Level Drill-Down Navigation:
  // null -> Level 1 (Category Icon Grid)
  // activeCategory != null && activeSubcategory == null -> Level 2 (Sub-Category Icon Grid)
  // activeCategory != null && activeSubcategory != null -> Level 3 (Items & Encrypted Proofs)
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);

  // Category Create / Edit Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<VaultCategory | null>(null);
  const [catEmoji, setCatEmoji] = useState('✨');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSubs, setCatSubs] = useState('');

  // Sub-Category Quick Add
  const [newSubName, setNewSubName] = useState('');
  const [addingSub, setAddingSub] = useState(false);

  // Item Create / Edit Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | null>(null);
  const [itemTitle, setItemTitle] = useState('');
  const [itemNotes, setItemNotes] = useState('');
  const [itemAttrs, setItemAttrs] = useState('brand: , size: ');
  const [itemError, setItemError] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [productImagePreview, setProductImagePreview] = useState<string | null>(null);
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [productImageLabel, setProductImageLabel] = useState('');
  const [generatingProductImage, setGeneratingProductImage] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const existing = loadStoredSession();
    if (existing) {
      setSession(existing);
      const cached = loadOfflineCache();
      if (cached) {
        setCategories(cached.categories);
        setItems(cached.items);
      }
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (session && isOnline) {
      void syncNow(session);
    }
  }, [session, isOnline]);

  async function syncNow(activeSession: AuthSession) {
    try {
      setSyncText('Syncing...');
      const client = createClient(activeSession.token);
      const data = await client.syncPull();
      clearPendingQueues();
      saveOfflineCache(data);
      setCategories(data.categories);
      setItems(data.items);
      setMembers(data.members || []);
      if (!activeMemberId && data.members?.length) {
        setActiveMemberId(activeSession.user.memberId || data.members[0].id);
      }
      try {
        const bData = await client.getTrackedBrands();
        setBrands(bData.brands);
        setBrandOffers(bData.offers);
      } catch {
        // Ignore if brands endpoint unavailable offline
      }
      try {
        const summary = await client.getUsefulSummary(activeMemberId || activeSession.user.memberId);
        setUsefulSummary(summary);
      } catch {
        // Ignore if offline
      }
      setSyncText('Synced');
    } catch {
      setSyncText('Offline Cache');
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'REGISTER' && regStep === 1) {
      if (!regName.trim() || !email.trim() || !password) {
        setAuthError('Please fill in Full Name, Email / Username, and Password first.');
        return;
      }
      setRegMeasurements(defaultMeasurementsForGender(regGender, Number(regAge) || 28));
      setRegStep(2);
      return;
    }

    try {
      const client = createClient();
      const nextSession =
        authMode === 'LOGIN'
          ? await client.login({ email, password })
          : await client.register({
              name: regName.trim(),
              email: email.trim(),
              password,
              gender: regGender,
              age: Number(regAge) || 25,
              measurements: regMeasurements
            });
      if (authMode === 'REGISTER' && typeof window !== 'undefined') {
        window.localStorage.setItem(
          'pfv_personal_clothing_sizes',
          JSON.stringify({
            waistInches: regMeasurements.waistInches ?? DEFAULT_PERSONAL_SIZES.waistInches,
            hipInches: regMeasurements.hipInches ?? DEFAULT_PERSONAL_SIZES.hipInches,
            inseamInches: regMeasurements.inseamInches ?? DEFAULT_PERSONAL_SIZES.inseamInches,
            thighInches: regMeasurements.thighInches ?? DEFAULT_PERSONAL_SIZES.thighInches,
            heightCm: regMeasurements.heightCm ?? DEFAULT_PERSONAL_SIZES.heightCm,
            chestInches: regMeasurements.chestInches ?? DEFAULT_PERSONAL_SIZES.chestInches,
            collarInches: regMeasurements.collarInches ?? DEFAULT_PERSONAL_SIZES.collarInches,
            shoulderInches: regMeasurements.shoulderInches ?? DEFAULT_PERSONAL_SIZES.shoulderInches,
            shirtTag: regMeasurements.shirtTag || DEFAULT_PERSONAL_SIZES.shirtTag,
            tshirtTag: regMeasurements.tshirtTag || DEFAULT_PERSONAL_SIZES.tshirtTag,
            gender: regGender
          })
        );
      }
      setRegStep(1);
      saveStoredSession(nextSession);
      setSession(nextSession);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  }

  function handleLogout() {
    saveStoredSession(null);
    setSession(null);
    setActiveCategoryId(null);
    setActiveSubcategory(null);
  }

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeCategoryId) || null,
    [categories, activeCategoryId]
  );

  const visibleItems = useMemo(() => {
    if (!activeCategory || !activeSubcategory) return [];
    return items.filter(
      (it) => it.categoryId === activeCategory.id && it.subcategory === activeSubcategory
    );
  }, [items, activeCategory, activeSubcategory]);

  function openNewCategory() {
    setEditingCat(null);
    setCatEmoji('✨');
    setCatName('');
    setCatDesc('');
    setCatSubs('👕 Clothing, 👟 Footwear, 💄 Beauty');
    setCatModalOpen(true);
  }

  function openEditCategory(cat: VaultCategory, e: React.MouseEvent) {
    e.stopPropagation();
    setEditingCat(cat);
    setCatEmoji(cat.emoji);
    setCatName(cat.name);
    setCatDesc(cat.description);
    setCatSubs(cat.subcategories.join(', '));
    setCatModalOpen(true);
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !catName.trim()) return;
    const subs = catSubs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const client = createClient(session.token);
    if (editingCat) {
      const updated = await client.updateCategory(editingCat.id, {
        name: catName.trim(),
        emoji: catEmoji || '📁',
        description: catDesc.trim(),
        subcategories: subs.length > 0 ? subs : ['General']
      });
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } else {
      const created = await client.createCategory({
        name: catName.trim(),
        emoji: catEmoji || '📁',
        description: catDesc.trim(),
        subcategories: subs.length > 0 ? subs : ['General']
      });
      setCategories((prev) => [...prev, created]);
    }
    setCatModalOpen(false);
  }

  async function handleDeleteCategory(cat: VaultCategory, e: React.MouseEvent) {
    e.stopPropagation();
    if (!session) return;
    await createClient(session.token).deleteCategory(cat.id);
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    if (activeCategoryId === cat.id) {
      setActiveCategoryId(null);
      setActiveSubcategory(null);
    }
  }

  async function handleAddSubcategory(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !activeCategory || !newSubName.trim()) return;
    const nextSubs = [...activeCategory.subcategories, newSubName.trim()];
    const updated = await createClient(session.token).updateCategory(activeCategory.id, {
      subcategories: nextSubs
    });
    setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setNewSubName('');
    setAddingSub(false);
  }

  function parseItemAttrs(raw: string): Record<string, string> {
    const attrs: Record<string, string> = {};
    raw
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((pair) => {
        const idx = pair.indexOf(':');
        if (idx > 0) {
          const k = pair.slice(0, idx).trim();
          const v = pair.slice(idx + 1).trim();
          if (k && v) attrs[k] = v;
        }
      });
    return attrs;
  }

  function stopCamera() {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    setCameraOpen(false);
  }

  async function startCamera() {
    setItemError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setItemError('Live camera not available in this browser — use Upload / Camera File button instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      cameraStreamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
        }
      }, 60);
    } catch (err) {
      setItemError(err instanceof Error ? err.message : 'Unable to access camera.');
    }
  }

  function captureCameraSnap() {
    const video = cameraVideoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setProductImagePreview(dataUrl);
    setProductImageFile(null);
    setProductImageLabel('camera-snap.jpg');
    stopCamera();
  }

  function handleSelectProductFile(file: File | null) {
    if (!file) return;
    setItemError('');
    setProductImageFile(file);
    setProductImageLabel(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProductImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleGenerateProductImage() {
    if (!session || !activeCategory) return;
    if (!itemTitle.trim()) {
      setItemError('Please enter a Title first so Gemini knows what product image to generate.');
      return;
    }
    setItemError('');
    setGeneratingProductImage(true);
    try {
      const res = await createClient(session.token).generateProductImage({
        title: itemTitle.trim(),
        categoryName: activeCategory.name,
        subcategory: activeSubcategory || 'General',
        attributes: parseItemAttrs(itemAttrs)
      });
      setProductImagePreview(res.imageDataUrl);
      setProductImageFile(null);
      setProductImageLabel(
        res.source === 'GEMINI_AI' ? 'gemini-product.png' : 'studio-product-card.svg'
      );
    } catch (err) {
      setItemError(err instanceof Error ? err.message : 'Failed to generate product image.');
    } finally {
      setGeneratingProductImage(false);
    }
  }

  function getRecordTemplate(categorySlug: string, subcategory: string): {
    titlePlaceholder: string;
    defaultAttrs: string;
    attrsPlaceholder: string;
    notesPlaceholder: string;
    imageLabel: string;
  } {
    const low = `${categorySlug} ${subcategory}`.toLowerCase();
    if (/travel|sightseeing|food spot|tour|hotel|flight|youtube/.test(low)) {
      return {
        titlePlaceholder: 'Title (e.g. Madurai Meenakshi Temple & Murugan Idli Shop)',
        defaultAttrs: 'location: , bestTime: , famousFood: , youtubeUrl: , mapsLink: ',
        attrsPlaceholder: 'location: Madurai, bestTime: 6 AM, famousFood: Jigarthanda, mapsLink: https://maps...',
        notesPlaceholder: 'Route plan, entry timings, parking, must-try food menu & tips',
        imageLabel: '📸 Spot / Travel Photo or Ticket (Optional)'
      };
    }
    if (/health|medicine|prescription|doctor|lab|wellness/.test(low)) {
      return {
        titlePlaceholder: 'Title (e.g. Paracetamol 500mg or Annual Health Checkup)',
        defaultAttrs: 'dosageMg: , timing: , doctor: , price: , expiry: ',
        attrsPlaceholder: 'dosageMg: 500mg, timing: After Food, doctor: Dr. Kumar, expiry: 2027-06',
        notesPlaceholder: 'When to use, allergies, pharmacy notes & follow-up date',
        imageLabel: '🏥 Prescription / Medicine Photo or Lab PDF (Optional)'
      };
    }
    if (/mobility|vehicle|rc|insurance|license|fastag|service/.test(low)) {
      return {
        titlePlaceholder: 'Title (e.g. Honda City RC & Comprehensive Insurance)',
        defaultAttrs: 'regNo: , expiryDate: , nextServiceKm: , oilChangedDate: ',
        attrsPlaceholder: 'regNo: TN-01-AB-1234, expiryDate: 2027-03-15, nextServiceKm: 45000',
        notesPlaceholder: 'Policy number, service center, tyre/battery warranty notes',
        imageLabel: '🚗 RC Book / Insurance / License Photo (Optional)'
      };
    }
    if (/pantry|grocery|bill|warranty/.test(low)) {
      return {
        titlePlaceholder: 'Title (e.g. Monthly Rice, Dal & Oil or Fridge Warranty)',
        defaultAttrs: 'quantity: , offlinePrice: , onlinePrice: , shopName: ',
        attrsPlaceholder: 'quantity: 5 kg, offlinePrice: ₹320, onlinePrice: ₹295, shopName: DMart',
        notesPlaceholder: 'Cheapest store comparison, monthly budget & bill details',
        imageLabel: '🧾 Bill / Receipt / Product Photo (Optional)'
      };
    }
    if (/learning|identity|school|certificate|passport|aadhaar|pan/.test(low)) {
      return {
        titlePlaceholder: 'Title (e.g. School Fee Receipt or Aadhaar / Passport)',
        defaultAttrs: 'idNumber: , institution: , validTill: ',
        attrsPlaceholder: 'idNumber: ..., institution: ..., validTill: 2030-01',
        notesPlaceholder: 'Important reference numbers, locker location or renewal notes',
        imageLabel: '📄 Certificate / ID Card / Document Photo (Optional)'
      };
    }
    return {
      titlePlaceholder: 'Title (e.g. Nike Pegasus Running Shoes or Jockey Bra)',
      defaultAttrs: 'brand: , size: , price: ',
      attrsPlaceholder: 'brand: Nike, size: UK 9, price: ₹4999',
      notesPlaceholder: 'Fit feedback, preferred store & color/shade notes',
      imageLabel: '🖼️ Product Image (Optional)'
    };
  }

  function openAddItemModal() {
    const tpl = getRecordTemplate(activeCategory?.slug || '', activeSubcategory || '');
    setEditingItem(null);
    setItemTitle('');
    setItemNotes('');
    setItemAttrs(tpl.defaultAttrs);
    setItemError('');
    setProductImagePreview(null);
    setProductImageFile(null);
    setProductImageLabel('');
    setItemModalOpen(true);
  }

  function openEditItemModal(item: VaultItem) {
    const tpl = getRecordTemplate(activeCategory?.slug || '', activeSubcategory || item.subcategory || '');
    setEditingItem(item);
    setItemTitle(item.title);
    setItemNotes(item.notes || '');
    const attrStr = Object.entries(item.attributes || {})
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(', ');
    setItemAttrs(attrStr || tpl.defaultAttrs);
    setItemError('');
    setProductImagePreview(null);
    setProductImageFile(null);
    setProductImageLabel('');
    setItemModalOpen(true);
  }

  function closeItemModal() {
    stopCamera();
    setItemModalOpen(false);
    setEditingItem(null);
    setItemError('');
    setProductImagePreview(null);
    setProductImageFile(null);
    setProductImageLabel('');
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !activeCategory || !activeSubcategory || !itemTitle.trim()) {
      setItemError('Please enter a Title before saving.');
      return;
    }

    setItemError('');
    setSavingItem(true);
    try {
      const attrs = parseItemAttrs(itemAttrs);
      let savedItem: VaultItem;
      if (editingItem) {
        savedItem = await createClient(session.token).updateItem(editingItem.id, {
          title: itemTitle.trim(),
          attributes: attrs,
          notes: itemNotes.trim()
        });
      } else {
        savedItem = await createClient(session.token).createItem({
          memberId: session.user.memberId,
          categoryId: activeCategory.id,
          subcategory: activeSubcategory,
          title: itemTitle.trim(),
          attributes: attrs,
          notes: itemNotes.trim()
        });
      }

      if (productImageFile) {
        const att = await createClient(session.token).uploadProof(
          savedItem.id,
          productImageFile,
          productImageFile.name
        );
        savedItem = { ...savedItem, attachments: [att, ...savedItem.attachments] };
      } else if (productImagePreview) {
        const blobRes = await fetch(productImagePreview);
        const blob = await blobRes.blob();
        const fileName = productImageLabel || 'product-image.png';
        const att = await createClient(session.token).uploadProof(savedItem.id, blob, fileName);
        savedItem = { ...savedItem, attachments: [att, ...savedItem.attachments] };
      }

      if (editingItem) {
        setItems((prev) => prev.map((it) => (it.id === savedItem.id ? savedItem : it)));
      } else {
        setItems((prev) => [savedItem, ...prev]);
      }
      setItemTitle('');
      setItemNotes('');
      setItemAttrs('brand: , size: ');
      closeItemModal();
    } catch (err) {
      setItemError(err instanceof Error ? err.message : 'Failed to save record.');
    } finally {
      setSavingItem(false);
    }
  }

  async function handleDeleteItem(itemId: string) {
    if (!session) return;
    await createClient(session.token).deleteItem(itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  }

  async function handleUploadProof(itemId: string, file: File | null) {
    if (!session || !file) return;
    const att = await createClient(session.token).uploadProof(itemId, file, file.name);
    setItems((prev) =>
      prev.map((it) =>
        it.id === itemId ? { ...it, attachments: [att, ...it.attachments] } : it
      )
    );
  }

  async function handleDownloadProof(attId: string, fileName: string) {
    if (!session) return;
    const res = await fetch(`${getApiBaseUrl()}/api/attachments/${attId}/download`, {
      headers: { Authorization: `Bearer ${session.token}` }
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!session) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 20px',
          backgroundImage:
            "linear-gradient(115deg, rgba(15, 23, 42, 0.88) 0%, rgba(15, 23, 42, 0.62) 50%, rgba(15, 23, 42, 0.85) 100%), url('/images/hero-bg.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1040,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 28,
            alignItems: 'center'
          }}
        >
          {/* Left Hero Section: Security + Daily Purchase & Guide */}
          <div style={{ color: '#ffffff', display: 'grid', gap: 16, padding: '8px 4px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(37, 99, 235, 0.28)',
                border: '1px solid rgba(147, 197, 253, 0.45)',
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                width: 'fit-content',
                color: '#dbeafe'
              }}
            >
              🛡️ End-to-End Encrypted Family Vault
            </div>

            <h1 style={{ margin: 0, fontSize: 36, fontWeight: 900, lineHeight: 1.15, color: '#ffffff' }}>
              Secure Your Personal Info. Guide Every Daily Purchase.
            </h1>

            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#cbd5e1' }}>
              Store sensitive identity proofs, medical records, and vehicle documents in an encrypted vault—while using AI-assisted sizing, fit guides, and price comparisons for smarter everyday shopping.
            </p>

            <div style={{ display: 'grid', gap: 10, marginTop: 4 }}>
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  fontSize: 13,
                  color: '#e2e8f0'
                }}
              >
                <strong style={{ color: '#93c5fd' }}>🔐 Private &amp; Encrypted:</strong> AES-256 protected records, PDF/image proofs, and mobile Fingerprint / Face ID / PIN lock.
              </div>
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  fontSize: 13,
                  color: '#e2e8f0'
                }}
              >
                <strong style={{ color: '#fde68a' }}>🛍️ Daily Purchase &amp; Fit Guide:</strong> Gender-wise apparel, footwear, Decathlon &amp; Indian brand guides, measurement diagrams, and AI virtual fit preview.
              </div>
            </div>
          </div>

          {/* Right Proper Login Card */}
          <div
            style={{
              width: '100%',
              maxWidth: 420,
              margin: '0 auto',
              padding: 28,
              backgroundColor: 'rgba(255, 255, 255, 0.98)',
              borderRadius: 20,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
              border: '1px solid #e2e8f0',
              color: '#0f172a'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  background: '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22
                }}
              >
                🛡️
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: '#0f172a' }}>
                  Personal &amp; Family Vault
                </h2>
                <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                  Sign in to access your encrypted vault
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                borderBottom: '1px solid #e2e8f0',
                marginBottom: 16,
                gap: 16
              }}
            >
              <button
                type="button"
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: authMode === 'LOGIN' ? '2px solid #1d4ed8' : '2px solid transparent',
                  padding: '8px 4px',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: authMode === 'LOGIN' ? '#1d4ed8' : '#64748b'
                }}
                onClick={() => {
                  setAuthMode('LOGIN');
                  setRegStep(1);
                  setAuthError('');
                }}
              >
                Existing Account
              </button>
              <button
                type="button"
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: authMode === 'REGISTER' ? '2px solid #1d4ed8' : '2px solid transparent',
                  padding: '8px 4px',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer',
                  color: authMode === 'REGISTER' ? '#1d4ed8' : '#64748b'
                }}
                onClick={() => {
                  setAuthMode('REGISTER');
                  setRegStep(1);
                  setEmail('');
                  setPassword('');
                  setAuthError('');
                }}
              >
                First-Time User
              </button>
            </div>

            <form onSubmit={handleLogin} style={{ display: 'grid', gap: 12 }}>
              {authMode === 'REGISTER' && (
                <>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                      Full Name
                    </label>
                    <input
                      className="input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box' }}
                      type="text"
                      placeholder="Enter your full name"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        Age
                      </label>
                      <input
                        className="input"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box' }}
                        type="number"
                        min={1}
                        max={120}
                        placeholder="Age"
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        Gender
                      </label>
                      <select
                        className="input"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box', backgroundColor: '#ffffff' }}
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value as 'MALE' | 'FEMALE')}
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Username or Email
                </label>
                <input
                  className="input"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box' }}
                  type="text"
                  placeholder="Enter your username or email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Password
                </label>
                <input
                  className="input"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box' }}
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {authError && (
                <div
                  style={{
                    background: '#fee2e2',
                    color: '#b91c1c',
                    padding: '8px 12px',
                    borderRadius: 8,
                    fontSize: 12
                  }}
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  backgroundColor: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 14,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                {authMode === 'LOGIN' ? 'Sign In' : 'Next: Enter Body Measurements →'}
              </button>
            </form>
          </div>
        </div>

        {/* Step 2 of Sign Up: Full 3D Body Scan & Measurements Modal */}
        {authMode === 'REGISTER' && regStep === 2 && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(15, 23, 42, 0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              zIndex: 70
            }}
          >
            <form
              onSubmit={handleLogin}
              className="card"
              style={{
                width: '100%',
                maxWidth: 880,
                maxHeight: '92vh',
                overflowY: 'auto',
                padding: 22,
                display: 'grid',
                gap: 14
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#0f172a' }}>
                    Step 2 of 2: Complete Body Measurements ({regName} • {regGender})
                  </h3>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    Review or adjust your body measurements below to finish creating your personal vault.
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRegStep(1)}
                >
                  ← Back to Account
                </button>
              </div>

              <MeasurementFields
                gender={regGender}
                value={regMeasurements}
                onChange={setRegMeasurements}
              />

              {authError && (
                <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '8px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                  ⚠ {authError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRegStep(1)}
                >
                  ← Back
                </button>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={async () => {
                      setAuthError('');
                      try {
                        const nextSession = await createClient().register({
                          name: regName.trim(),
                          email: email.trim(),
                          password,
                          gender: regGender,
                          age: Number(regAge) || 25
                        });
                        setRegStep(1);
                        saveStoredSession(nextSession);
                        setSession(nextSession);
                      } catch (err) {
                        setAuthError(err instanceof Error ? err.message : 'Sign up failed');
                      }
                    }}
                  >
                    Skip for Now &amp; Enter Vault →
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', fontSize: 14 }}
                  >
                    Complete Sign Up &amp; Enter Vault ✓
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Header */}
      <header
        style={{
          background: '#0f172a',
          color: '#ffffff',
          padding: '14px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          onClick={() => {
            setActiveCategoryId(null);
            setActiveSubcategory(null);
          }}
        >
          <span style={{ fontSize: 22 }}>🛡️</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Personal & Family Vault</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>
              {session.user.name} • {isOnline ? 'Online' : 'Offline'} • {syncText}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {session.user.role === 'OWNER' ? (
            <select
              className="input"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12, fontWeight: 700 }}
              value={adminGenderView}
              onChange={(e) =>
                setAdminGenderView(e.target.value as 'ALL' | 'MALE' | 'FEMALE')
              }
            >
              <option value="ALL">👑 Admin: All Genders</option>
              <option value="MALE">👨 Preview: Male Only</option>
              <option value="FEMALE">👩 Preview: Female Only</option>
            </select>
          ) : (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '5px 10px',
                borderRadius: 999,
                background: '#1e40af',
                color: '#ffffff'
              }}
            >
              {session.user.gender === 'FEMALE' ? '👩 Female' : '👨 Male'}
              {session.user.age ? ` • ${session.user.age} yrs` : ''}
            </span>
          )}
          {(activeCategory || activeSubcategory) && (
            <button
              className="btn btn-secondary"
              onClick={() => {
                setActiveCategoryId(null);
                setActiveSubcategory(null);
              }}
            >
              🏠 Home
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => void syncNow(session)}>
            🔄 Sync
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setBrandsModalOpen(true)}
            style={{ position: 'relative' }}
          >
            🏷️ Brands &amp; Offers
            {brandOffers.filter((o) => !o.isRead).length > 0 && (
              <span
                style={{
                  marginLeft: 6,
                  background: '#dc2626',
                  color: '#ffffff',
                  borderRadius: 999,
                  padding: '1px 6px',
                  fontSize: 10,
                  fontWeight: 800
                }}
              >
                {brandOffers.filter((o) => !o.isRead).length}
              </span>
            )}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setMobileAppModalOpen(true)}
          >
            📱 Mobile App
          </button>
          <button
            onClick={() => setProfileModalOpen(true)}
            title="Edit Profile, Change Password & Manage Family Members"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#1e293b',
              color: '#ffffff',
              border: '1px solid #334155',
              borderRadius: 999,
              padding: '4px 12px 4px 5px',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 700
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                fontWeight: 900
              }}
            >
              {getInitials(
                members.find((m) => m.id === activeMemberId)?.name || session.user.name
              )}
            </span>
            <span>
              {members.find((m) => m.id === activeMemberId)?.name || session.user.name}
            </span>
            <span style={{ fontSize: 10, color: '#94a3b8' }}>▾</span>
          </button>
          <button className="btn btn-danger" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: '28px auto', padding: '0 20px' }}>
        {/* LEVEL 1: QUICK SEARCH + GEMINI USEFUL SUMMARY + CATEGORY ICONS */}
        {!activeCategory && (
          <div style={{ display: 'grid', gap: 18 }}>
            {/* Quick Find Across All Saved Records */}
            <div className="card" style={{ padding: 14, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{ flex: 1, minWidth: 220 }}
                  placeholder="🔍 Quick Find: search saved sizes, medicines, vehicle RC, groceries, bills..."
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                />
                {quickSearch && (
                  <button className="btn btn-secondary" onClick={() => setQuickSearch('')}>
                    Clear
                  </button>
                )}
              </div>
              {quickSearch.trim() && (
                <div style={{ display: 'grid', gap: 8 }}>
                  {(() => {
                    const q = quickSearch.trim().toLowerCase();
                    const matches = items.filter(
                      (it) =>
                        it.title.toLowerCase().includes(q) ||
                        it.subcategory.toLowerCase().includes(q) ||
                        (it.notes || '').toLowerCase().includes(q) ||
                        JSON.stringify(it.attributes || {}).toLowerCase().includes(q)
                    );
                    if (matches.length === 0) {
                      return (
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          No saved records matched &quot;{quickSearch}&quot;.
                        </div>
                      );
                    }
                    return matches.slice(0, 8).map((it) => (
                      <div
                        key={it.id}
                        onClick={() => openEditItemModal(it)}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          cursor: 'pointer'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13 }}>{it.title}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            {it.subcategory} {it.notes ? `• ${it.notes}` : ''}
                          </div>
                        </div>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '4px 10px', fontSize: 11 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditItemModal(it);
                          }}
                        >
                          ✏️ Edit
                        </button>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>

            {/* Gemini Useful Daily Summary & 1-Glance Size Card */}
            {usefulSummary && (
              <div
                className="card"
                style={{
                  padding: 16,
                  background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
                  borderColor: '#bfdbfe',
                  display: 'grid',
                  gap: 10
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ fontWeight: 900, fontSize: 14, color: '#1e3a8a' }}>
                    ✨ Everyday Useful Summary ({usefulSummary.source === 'GEMINI_AI' ? 'Gemini AI' : 'Smart Vault'})
                  </div>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: 11 }}
                    disabled={loadingSummary}
                    onClick={async () => {
                      setLoadingSummary(true);
                      try {
                        const s = await createClient(session.token).getUsefulSummary(
                          activeMemberId || session.user.memberId
                        );
                        setUsefulSummary(s);
                      } finally {
                        setLoadingSummary(false);
                      }
                    }}
                  >
                    {loadingSummary ? 'Analyzing...' : '✨ Refresh Useful Summary'}
                  </button>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid #dbeafe', borderRadius: 10, padding: '8px 12px', fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                  📏 <strong>My Quick Sizes:</strong> {usefulSummary.quickSizeCard}
                </div>

                <div style={{ display: 'grid', gap: 4 }}>
                  {usefulSummary.highlights.map((h) => (
                    <div key={h} style={{ fontSize: 12, color: '#334155' }}>
                      • {h}
                    </div>
                  ))}
                </div>

                {usefulSummary.missingEssentials.length > 0 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', paddingTop: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>Quick Add Useful Details:</span>
                    {usefulSummary.missingEssentials.map((m) => (
                      <button
                        key={m.title}
                        className="btn btn-primary"
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        title={m.reason}
                        onClick={() => {
                          const cat = categories.find((c) => c.slug === m.categorySlug);
                          if (cat) {
                            setActiveCategoryId(cat.id);
                            const subMatch = cat.subcategories.find((s) =>
                              s.toLowerCase().includes(m.subcategory.toLowerCase().split(' ')[0])
                            );
                            setActiveSubcategory(subMatch || cat.subcategories[0] || m.subcategory);
                          }
                        }}
                      >
                        + {m.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18,
                flexWrap: 'wrap',
                gap: 10
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Categories</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                  Choose a category to view its sub-categories and records
                </p>
              </div>
              <button className="btn btn-primary" onClick={openNewCategory}>
                + New Category
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 16
              }}
            >
              {categories
                .filter((cat) => {
                  const isAdmin = session.user.role === 'OWNER';
                  const activeGender = isAdmin
                    ? adminGenderView
                    : session.user.gender || 'ALL';
                  if (activeGender === 'ALL') return true;
                  return cat.genderScope === 'ALL' || cat.genderScope === activeGender;
                })
                .map((cat) => {
                  const activeGender =
                    session.user.role === 'OWNER'
                      ? adminGenderView
                      : session.user.gender || 'ALL';
                  const meta = getGenderAdaptiveCategoryMeta(cat, activeGender);
                  const visibleSubs = filterSubcategoriesForGender(cat.subcategories, activeGender);
                  return (
                    <div
                      key={cat.id}
                      onClick={() => {
                        setActiveCategoryId(cat.id);
                        setActiveSubcategory(null);
                      }}
                      className="card"
                      style={{
                        padding: 20,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        gap: 10,
                        position: 'relative',
                        transition: 'transform 0.15s ease'
                      }}
                    >
                      <div
                        style={{
                          width: 68,
                          height: 68,
                          borderRadius: 20,
                          background: '#eff6ff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 34
                        }}
                      >
                        {meta.emoji}
                      </div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>
                        {meta.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.4 }}>
                        {meta.description}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: '#1d4ed8',
                          background: '#eff6ff',
                          padding: '3px 10px',
                          borderRadius: 999
                        }}
                      >
                        {visibleSubs.length} Sub-categories →
                      </div>

                      <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '4px 9px', fontSize: 11 }}
                          onClick={(e) => openEditCategory(cat, e)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '4px 9px', fontSize: 11 }}
                          onClick={(e) => void handleDeleteCategory(cat, e)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
            </div>
          </div>
        )}

        {/* LEVEL 2: SUB-CATEGORY ICONS INSIDE SELECTED CATEGORY */}
        {activeCategory && !activeSubcategory && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18,
                flexWrap: 'wrap',
                gap: 10
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setActiveCategoryId(null);
                    setActiveSubcategory(null);
                  }}
                >
                  🏠 Home
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setActiveCategoryId(null)}
                >
                  ← Back
                </button>
                <div>
                  {(() => {
                    const activeGender =
                      session.user.role === 'OWNER'
                        ? adminGenderView
                        : session.user.gender || 'ALL';
                    const meta = getGenderAdaptiveCategoryMeta(activeCategory, activeGender);
                    return (
                      <>
                        <h2 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>
                          {meta.emoji} {meta.name}
                        </h2>
                        <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                          {meta.description}
                        </p>
                      </>
                    );
                  })()}
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => setAddingSub((v) => !v)}>
                + Add Sub-Category
              </button>
            </div>

            {addingSub && (
              <form
                onSubmit={handleAddSubcategory}
                className="card"
                style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 8 }}
              >
                <input
                  className="input"
                  placeholder="e.g. 🕶️ Sunglasses & Eyewear"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary">
                  Save
                </button>
              </form>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 16
              }}
            >
              {filterSubcategoriesForGender(
                activeCategory.subcategories,
                session.user.role === 'OWNER'
                  ? adminGenderView
                  : session.user.gender || 'ALL'
              ).map((sub) => {
                const { icon, title } = splitEmojiAndTitle(sub);
                const count = items.filter(
                  (i) => i.categoryId === activeCategory.id && i.subcategory === sub
                ).length;
                return (
                  <div
                    key={sub}
                    onClick={() => setActiveSubcategory(sub)}
                    className="card"
                    style={{
                      padding: 22,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: 10
                    }}
                  >
                    <div
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 18,
                        background: '#f0fdf4',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 32
                      }}
                    >
                      {icon}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>
                      {title}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {count} {count === 1 ? 'record' : 'records'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LEVEL 3: RECORDS & ENCRYPTED PROOF VAULT FOR SUB-CATEGORY */}
        {activeCategory && activeSubcategory && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18,
                flexWrap: 'wrap',
                gap: 10
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setActiveCategoryId(null);
                    setActiveSubcategory(null);
                  }}
                >
                  🏠 Home
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setActiveSubcategory(null)}
                >
                  ← Back to {activeCategory.name}
                </button>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                  {activeSubcategory}
                </h2>
              </div>
              <button className="btn btn-primary" onClick={openAddItemModal}>
                + Add Record
              </button>
            </div>

            {activeCategory.slug === 'intimates-loungewear' &&
            (activeSubcategory.toLowerCase().includes('women') ||
              activeSubcategory.toLowerCase().includes('bra') ||
              activeSubcategory.toLowerCase().includes('camisole')) ? (
              <WomensIntimatesView
                activeSubcategory={activeSubcategory}
                items={visibleItems}
                onSaveToVault={async (title, attributes, notes) => {
                  const created = await createClient(session.token).createItem({
                    memberId: session.user.memberId,
                    categoryId: activeCategory.id,
                    subcategory: activeSubcategory,
                    title,
                    attributes,
                    notes
                  });
                  setItems((prev) => [created, ...prev]);
                }}
                onDeleteItem={handleDeleteItem}
                onEditItem={openEditItemModal}
                onUploadProof={handleUploadProof}
                onDownloadProof={handleDownloadProof}
              />
            ) : activeCategory.slug === 'footwear-sneakers' ||
            /heel|wedge|ballerina|running|sport|jutti|kolhapuri|school shoe|footwear|sandal|slipper|sneaker/i.test(
              activeSubcategory
            ) ? (
              <FootwearView
                activeSubcategory={activeSubcategory}
                items={visibleItems}
                onSaveToVault={async (title, attributes, notes) => {
                  const created = await createClient(session.token).createItem({
                    memberId: session.user.memberId,
                    categoryId: activeCategory.id,
                    subcategory: activeSubcategory,
                    title,
                    attributes,
                    notes
                  });
                  setItems((prev) => [created, ...prev]);
                }}
                onDeleteItem={handleDeleteItem}
                onEditItem={openEditItemModal}
                onUploadProof={handleUploadProof}
                onDownloadProof={handleDownloadProof}
              />
            ) : /clothing|ramraj|quechua|domyos|activewear|saree|kurti|anarkali|chudithar|uniform/i.test(
              activeSubcategory
            ) ? (
              <ClothingWardrobeView
                token={session.token}
                items={visibleItems}
                initialType={
                  activeSubcategory.toLowerCase().includes('ramraj')
                    ? 'TRADITIONAL'
                    : /quechua|domyos|activewear/i.test(activeSubcategory)
                      ? 'DECATHLON'
                      : /saree/i.test(activeSubcategory)
                        ? 'SAREES'
                        : /kurti|anarkali|chudithar/i.test(activeSubcategory)
                          ? 'CHUDITHAR'
                          : /uniform/i.test(activeSubcategory)
                            ? 'UNIFORMS'
                            : null
                }
                viewerGender={
                  session.user.role === 'OWNER'
                    ? adminGenderView === 'ALL'
                      ? undefined
                      : adminGenderView
                    : session.user.gender
                }
                userAge={session.user.age}
                isAdmin={session.user.role === 'OWNER' && adminGenderView === 'ALL'}
                onSaveStyleToVault={async (title, attributes, notes) => {
                  const created = await createClient(session.token).createItem({
                    memberId: session.user.memberId,
                    categoryId: activeCategory.id,
                    subcategory: activeSubcategory,
                    title,
                    attributes,
                    notes
                  });
                  setItems((prev) => [created, ...prev]);
                }}
                onDeleteItem={handleDeleteItem}
                onEditItem={openEditItemModal}
                onUploadProof={handleUploadProof}
                onDownloadProof={handleDownloadProof}
              />
            ) : (
              <div style={{ display: 'grid', gap: 16 }}>
                {(() => {
                  const guide = getSubcategoryVisualGuide(activeCategory.slug, activeSubcategory);
                  if (!guide) return null;
                  return (
                    <div
                      className="card"
                      style={{
                        padding: 16,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                        gap: 16,
                        alignItems: 'center',
                        background: '#ffffff'
                      }}
                    >
                      <div
                        style={{
                          borderRadius: 12,
                          overflow: 'hidden',
                          border: '1px solid #cbd5e1',
                          background: '#f8fafc',
                          maxHeight: 280
                        }}
                      >
                        <img
                          src={guide.image}
                          alt={activeSubcategory}
                          style={{
                            width: '100%',
                            height: 260,
                            objectFit: 'cover',
                            objectPosition: 'center',
                            display: 'block'
                          }}
                        />
                      </div>
                      <div style={{ display: 'grid', gap: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase' }}>
                          📸 Style Sample &amp; Buying Guide
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 16, color: '#0f172a' }}>
                          {activeSubcategory}
                        </div>
                        <div style={{ fontSize: 12, color: '#334155' }}>
                          <strong>Popular Brands:</strong> {guide.brands}
                        </div>
                        <div
                          style={{
                            background: '#ecfdf5',
                            border: '1px solid #a7f3d0',
                            borderRadius: 8,
                            padding: '8px 10px',
                            fontSize: 12,
                            color: '#065f46'
                          }}
                        >
                          <strong>📏 Size Guide:</strong> {guide.sizeTip}
                        </div>
                        <div
                          style={{
                            background: '#fffbeb',
                            border: '1px solid #fde68a',
                            borderRadius: 8,
                            padding: '8px 10px',
                            fontSize: 12,
                            color: '#78350f'
                          }}
                        >
                          <strong>🛍️ Buying Tip:</strong> {guide.buyingGuide}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {visibleItems.length === 0 ? (
                  <div className="card" style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>
                    No saved records yet in <strong>{activeSubcategory}</strong>. Click <strong>+ Add Record</strong> to save your personal size, shade, or bill/photo/PDF proof.
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                      gap: 14
                    }}
                  >
                    {visibleItems.map((item) => (
                      <div
                        key={item.id}
                        className="card"
                        onClick={() => openEditItemModal(item)}
                        style={{ padding: 16, display: 'grid', gap: 10, cursor: 'pointer' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>{item.title}</h3>
                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                            <button
                              className="btn btn-secondary"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => openEditItemModal(item)}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              className="btn btn-danger"
                              style={{ padding: '4px 8px', fontSize: 11 }}
                              onClick={() => void handleDeleteItem(item.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        {Object.keys(item.attributes).length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {Object.entries(item.attributes).map(([k, v]) => (
                              <span
                                key={k}
                                style={{
                                  fontSize: 11,
                                  background: '#f1f5f9',
                                  padding: '3px 8px',
                                  borderRadius: 6
                                }}
                              >
                                <strong>{k}:</strong> {String(v)}
                              </span>
                            ))}
                          </div>
                        )}
                        {item.notes && (
                          <p style={{ margin: 0, fontSize: 12, color: '#475569' }}>{item.notes}</p>
                        )}

                        <div
                          style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: 11, fontWeight: 700 }}>
                              📎 Encrypted Proofs ({item.attachments.length})
                            </span>
                            <label className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: 11, cursor: 'pointer' }}>
                              + Upload File
                              <input
                                type="file"
                                style={{ display: 'none' }}
                                onChange={(e) =>
                                  void handleUploadProof(item.id, e.target.files?.[0] || null)
                                }
                              />
                            </label>
                          </div>
                          {item.attachments.map((att) => (
                            <div
                              key={att.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                background: '#eff6ff',
                                padding: '5px 8px',
                                borderRadius: 6,
                                fontSize: 11,
                                marginTop: 6
                              }}
                            >
                              <span>🔒 {att.fileName}</span>
                              <button
                                className="btn btn-primary"
                                style={{ padding: '2px 8px', fontSize: 10 }}
                                onClick={() => void handleDownloadProof(att.id, att.fileName)}
                              >
                                View
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Category Create / Edit Modal */}
      {catModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 50
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 440, padding: 20 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
              {editingCat ? 'Edit Category' : 'New Category'}
            </h3>
            <form onSubmit={handleSaveCategory} style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr', gap: 8 }}>
                <input
                  className="input"
                  value={catEmoji}
                  onChange={(e) => setCatEmoji(e.target.value)}
                  placeholder="✨"
                />
                <input
                  className="input"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category Name (e.g. Apparel & Style)"
                  required
                />
              </div>
              <input
                className="input"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short description"
              />
              <input
                className="input"
                value={catSubs}
                onChange={(e) => setCatSubs(e.target.value)}
                placeholder="Sub-categories (comma separated)"
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setCatModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Item Modal */}
      {itemModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 50
          }}
        >
          <div className="card" style={{ width: '100%', maxWidth: 480, padding: 20, maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800 }}>
              {editingItem ? `Edit Record in ${activeSubcategory}` : `Add Record to ${activeSubcategory}`}
            </h3>
            {itemError && (
              <div style={{ marginBottom: 10, padding: '8px 10px', borderRadius: 8, background: '#fee2e2', color: '#991b1b', fontSize: 12, fontWeight: 600 }}>
                ⚠ {itemError}
              </div>
            )}
            {(() => {
              const tpl = getRecordTemplate(activeCategory?.slug || '', activeSubcategory || editingItem?.subcategory || '');
              return (
                <form onSubmit={handleCreateItem} style={{ display: 'grid', gap: 10 }}>
                  <input
                    className="input"
                    placeholder={tpl.titlePlaceholder}
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    required
                  />
                  <input
                    className="input"
                    placeholder={tpl.attrsPlaceholder}
                    value={itemAttrs}
                    onChange={(e) => setItemAttrs(e.target.value)}
                  />
                  <textarea
                    className="input"
                    rows={3}
                    placeholder={tpl.notesPlaceholder}
                    value={itemNotes}
                    onChange={(e) => setItemNotes(e.target.value)}
                  />

                  {/* Product / Spot / Document Image: Gemini Generate / Upload / Take Photo */}
                  <div style={{ padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0', display: 'grid', gap: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                      {tpl.imageLabel}
                    </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 10px', fontSize: 11 }}
                    disabled={generatingProductImage}
                    onClick={handleGenerateProductImage}
                  >
                    {generatingProductImage ? 'Generating...' : '✨ Generate with Gemini'}
                  </button>
                  <label className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: 11, cursor: 'pointer' }}>
                    📁 Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleSelectProductFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 10px', fontSize: 11 }}
                    onClick={cameraOpen ? stopCamera : startCamera}
                  >
                    {cameraOpen ? '✕ Close Camera' : '📷 Take Photo'}
                  </button>
                </div>

                {cameraOpen && (
                  <div style={{ display: 'grid', gap: 6 }}>
                    <video
                      ref={cameraVideoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{ width: '100%', maxHeight: 200, borderRadius: 8, background: '#0f172a' }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={captureCameraSnap}
                    >
                      📸 Capture Snap
                    </button>
                  </div>
                )}

                {productImagePreview && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 4 }}>
                    <img
                      src={productImagePreview}
                      alt="Product preview"
                      style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff' }}
                    />
                    <div style={{ flex: 1, fontSize: 11, color: '#475569' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{productImageLabel || 'Selected image'}</div>
                      <div>Will be encrypted &amp; saved with this record.</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '4px 8px', fontSize: 11 }}
                      onClick={() => {
                        setProductImagePreview(null);
                        setProductImageFile(null);
                        setProductImageLabel('');
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeItemModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingItem}>
                  {savingItem ? 'Saving...' : editingItem ? 'Save Changes' : 'Save Record'}
                </button>
              </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* Tracked Brands, Shops & Daily Offer Notifications Modal */}
      {session && (
        <BrandsOffersModal
          open={brandsModalOpen}
          session={session}
          brands={brands}
          offers={brandOffers}
          onClose={() => setBrandsModalOpen(false)}
          onRefresh={async () => {
            const bData = await createClient(session.token).getTrackedBrands();
            setBrands(bData.brands);
            setBrandOffers(bData.offers);
          }}
        />
      )}

      {/* Profile, Change Password & Family Members Modal */}
      {session && (
        <ProfileFamilyModal
          open={profileModalOpen}
          session={session}
          members={members}
          activeMemberId={activeMemberId || session.user.memberId}
          onClose={() => setProfileModalOpen(false)}
          onUpdateSessionUser={(patch) => {
            const nextSession: AuthSession = {
              ...session,
              user: { ...session.user, ...patch }
            };
            setSession(nextSession);
            saveStoredSession(nextSession);
          }}
          onMembersChanged={(nextMembers) => setMembers(nextMembers)}
          onSelectActiveMember={(member) => {
            setActiveMemberId(member.id);
            if (session.user.role === 'OWNER') {
              setAdminGenderView(member.gender === 'OTHER' ? 'ALL' : member.gender);
            }
          }}
        />
      )}

      {/* Mobile App Download Menu Modal (Only shown after Sign In / Sign Up) */}
      {mobileAppModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            zIndex: 60
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 440,
              padding: 24,
              backgroundColor: '#ffffff',
              borderRadius: 18,
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              display: 'grid',
              gap: 12
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                📱 Personal &amp; Family Vault Mobile App
              </h3>
              <button
                type="button"
                onClick={() => setMobileAppModalOpen(false)}
                style={{ background: 'transparent', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
              Install the Android app to store your personal information in an encrypted local mobile database, unlock with <strong>Fingerprint, Face ID, or 6-Digit PIN</strong>, and sync seamlessly with the web portal.
            </p>
            <a
              href="/downloads/Personal-Family-Vault.apk"
              download="Personal-Family-Vault.apk"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '12px 16px',
                borderRadius: 10,
                backgroundColor: '#1d4ed8',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none'
              }}
            >
              ⬇️ Download Android App (.apk)
            </a>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMobileAppModalOpen(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
