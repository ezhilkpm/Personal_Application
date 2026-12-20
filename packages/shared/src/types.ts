export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type Relationship =
  | 'SELF'
  | 'WIFE'
  | 'HUSBAND'
  | 'SON'
  | 'DAUGHTER'
  | 'FATHER'
  | 'MOTHER'
  | 'SISTER'
  | 'BROTHER'
  | 'OTHER';

export interface MemberMeasurements {
  heightCm?: number;
  weightKg?: number;
  waistInches?: number;
  hipInches?: number;
  inseamInches?: number;
  thighInches?: number;
  shoulderInches?: number;
  chestInches?: number;
  collarInches?: number;
  underbustInches?: number;
  braSize?: string;
  kurtiLengthInches?: number;
  footLengthCm?: number;
  shirtTag?: string;
  tshirtTag?: string;
}

export type PrivacyLevel = 'PUBLIC_FAMILY' | 'RESTRICTED_PARENTS' | 'PRIVATE_OWNER' | 'SPOUSE_SHARED';

export interface FamilyMember {
  id: string;
  familyId: string;
  name: string;
  relationship: Relationship;
  gender: Gender;
  dateOfBirth: string;
  age: number;
  bloodGroup?: string;
  avatarEmoji?: string;
  measurements?: MemberMeasurements;
  isPrimaryAccount: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VaultCategory {
  id: string;
  familyId: string;
  name: string;
  slug: string;
  emoji: string;
  description: string;
  parentGroup: 'CLOTHING_AND_PERSONAL' | 'HEALTH' | 'ASSETS_AND_MOTORS' | 'FINANCE_AND_GROCERY' | 'TRAVEL_AND_EDUCATION' | 'CUSTOM';
  privacyLevel: PrivacyLevel;
  genderScope: 'ALL' | 'MALE' | 'FEMALE';
  subcategories: string[];
  isSystemDefault: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface ProofAttachment {
  id: string;
  itemId: string;
  familyId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  encrypted: boolean;
  uploadedAt: string;
}

export interface VaultItem {
  id: string;
  familyId: string;
  memberId: string;
  categoryId: string;
  subcategory: string;
  title: string;
  /** Structured attributes (size, fit, brand, mg, expiry, price, etc.) */
  attributes: Record<string, string | number | boolean>;
  /** AES-256-GCM encrypted JSON blob for sensitive/private fields */
  encryptedPayload?: string;
  notes: string;
  attachments: ProofAttachment[];
  syncStatus?: 'SYNCED' | 'PENDING_UPLOAD';
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface PermissionRule {
  id: string;
  familyId: string;
  viewerMemberId: string;
  targetMemberId: string;
  categorySlug: string;
  canView: boolean;
  canEdit: boolean;
}

export interface AuthSession {
  token: string;
  familyId: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'OWNER' | 'MEMBER';
    memberId: string;
    gender?: Gender;
    age?: number;
  };
}

export interface GeminiValidationResult {
  valid: boolean;
  suggestedCategory: string;
  suggestedParentGroup: VaultCategory['parentGroup'];
  suggestedSubcategories: string[];
  genderScope: VaultCategory['genderScope'];
  notes: string;
  source: 'GEMINI_AI' | 'LOCAL_RULES';
}

export interface TrackedBrand {
  id: string;
  familyId: string;
  brandName: string;
  shopName: string;
  websiteUrl: string;
  categoryHint: string;
  targetDiscountPct: number;
  notes: string;
  lastCheckedAt?: string | null;
  lastStatus?: string;
  createdAt: string;
}

export interface BrandOfferNotification {
  id: string;
  familyId: string;
  brandId: string;
  brandName: string;
  shopName: string;
  websiteUrl: string;
  offerTitle: string;
  discountBadge: string;
  source: 'LIVE_SITE' | 'GEMINI_AI' | 'DAILY_SCAN';
  isRead: boolean;
  detectedAt: string;
}

export interface SyncPullResponse {
  serverTime: string;
  members: FamilyMember[];
  categories: VaultCategory[];
  items: VaultItem[];
  permissions: PermissionRule[];
}

export interface SyncPushPayload {
  clientTime: string;
  categories?: VaultCategory[];
  items?: VaultItem[];
  members?: FamilyMember[];
}
