'use client';

import React, { useEffect, useState } from 'react';
import {
  AuthSession,
  DEFAULT_PERSONAL_SIZES,
  FamilyMember,
  Gender,
  MemberMeasurements,
  Relationship
} from '@family-vault/shared';
import { createClient } from '../lib/offlineSync';

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const RELATIONSHIP_OPTIONS: Array<{ value: Relationship; label: string; defaultGender?: Gender }> = [
  { value: 'SON', label: 'Son / Child (Male)', defaultGender: 'MALE' },
  { value: 'DAUGHTER', label: 'Daughter / Child (Female)', defaultGender: 'FEMALE' },
  { value: 'HUSBAND', label: 'Husband', defaultGender: 'MALE' },
  { value: 'WIFE', label: 'Wife', defaultGender: 'FEMALE' },
  { value: 'FATHER', label: 'Father', defaultGender: 'MALE' },
  { value: 'MOTHER', label: 'Mother', defaultGender: 'FEMALE' },
  { value: 'SISTER', label: 'Sister', defaultGender: 'FEMALE' },
  { value: 'BROTHER', label: 'Brother', defaultGender: 'MALE' },
  { value: 'OTHER', label: 'Other Family Member' }
];

export function defaultMeasurementsForGender(gender: Gender, age: number): MemberMeasurements {
  const isChild = age < 14;
  if (gender === 'FEMALE') {
    return {
      heightCm: isChild ? 132 : 160,
      weightKg: isChild ? 30 : 58,
      chestInches: isChild ? 26 : 36,
      underbustInches: isChild ? 23 : 31.5,
      braSize: isChild ? 'N/A' : '34B',
      waistInches: isChild ? 23 : 30,
      hipInches: isChild ? 27 : 38,
      shoulderInches: isChild ? 12.5 : 15,
      kurtiLengthInches: isChild ? 30 : 42,
      inseamInches: isChild ? 22 : 28,
      thighInches: isChild ? 15 : 21,
      footLengthCm: isChild ? 20.5 : 24,
      shirtTag: isChild ? 'S (Kids)' : 'M / 36',
      tshirtTag: isChild ? 'S (Kids)' : 'M'
    };
  }
  return {
    heightCm: isChild ? 136 : 172,
    weightKg: isChild ? 32 : 70,
    chestInches: isChild ? 27 : DEFAULT_PERSONAL_SIZES.chestInches,
    collarInches: isChild ? 12.5 : DEFAULT_PERSONAL_SIZES.collarInches,
    shoulderInches: isChild ? 13 : DEFAULT_PERSONAL_SIZES.shoulderInches,
    waistInches: isChild ? 24 : DEFAULT_PERSONAL_SIZES.waistInches,
    hipInches: isChild ? 28 : DEFAULT_PERSONAL_SIZES.hipInches,
    inseamInches: isChild ? 23 : DEFAULT_PERSONAL_SIZES.inseamInches,
    thighInches: isChild ? 15.5 : DEFAULT_PERSONAL_SIZES.thighInches,
    footLengthCm: isChild ? 21 : 26.5,
    shirtTag: isChild ? '28 / Kids' : DEFAULT_PERSONAL_SIZES.shirtTag,
    tshirtTag: isChild ? 'S (Kids)' : DEFAULT_PERSONAL_SIZES.tshirtTag
  };
}

export function MeasurementFields({
  gender,
  value,
  onChange
}: {
  gender: Gender;
  value: MemberMeasurements;
  onChange: (next: MemberMeasurements) => void;
}) {
  const [activeZone, setActiveZone] = useState<keyof MemberMeasurements | null>(null);

  useEffect(() => {
    setActiveZone(null);
  }, [gender]);

  const guideImage =
    gender === 'FEMALE'
      ? '/images/styles/measurement-3d-female.jpg'
      : '/images/styles/measurement-3d-male.jpg';

  const ZONE_GUIDES: Record<
    string,
    { title: string; color: string; image: string; tip: string }
  > = {
    chestInches: {
      title: gender === 'FEMALE' ? 'FULL BUST (APEX)' : 'CHEST CIRCUMFERENCE',
      color: '#ec4899',
      image: gender === 'FEMALE' ? '/images/styles/guide-bust-full.jpg' : '/images/styles/guide-chest-male.jpg',
      tip:
        gender === 'FEMALE'
          ? 'Wrap tape horizontally around the fullest apex of your bust over a non-padded everyday bra without compressing.'
          : 'Wrap tape horizontally around the fullest part of your chest right under the armpits while breathing normally.'
    },
    underbustInches: {
      title: 'UNDERBUST (RIBCAGE BAND)',
      color: '#a855f7',
      image: '/images/styles/guide-underbust.jpg',
      tip: 'Measure snugly around your ribcage directly under your bust, parallel to the floor while exhaling gently. Determines band size (30/32/34/36).'
    },
    waistInches: {
      title: gender === 'FEMALE' ? 'NATURAL WAIST' : 'WAIST (TROUSER LINE)',
      color: '#22d3ee',
      image: gender === 'FEMALE' ? '/images/styles/guide-waist-female.jpg' : '/images/styles/guide-waist-male.jpg',
      tip:
        gender === 'FEMALE'
          ? 'Measure around the narrowest part of your torso just above your belly button without sucking in.'
          : 'Measure around your natural trouser waistband (~1.5" below navel) with 1 finger of comfort ease.'
    },
    hipInches: {
      title: 'HIPS / SEAT CIRCUMFERENCE',
      color: '#eab308',
      image: '/images/styles/guide-hips.jpg',
      tip: 'Stand with feet together and measure around the widest part of your hips and seat.'
    },
    shoulderInches: {
      title: 'SHOULDER WIDTH',
      color: '#10b981',
      image: gender === 'FEMALE' ? '/images/styles/guide-shoulders-female.jpg' : '/images/styles/guide-shoulders.jpg',
      tip: 'Measure straight across your upper back from the outer tip of one shoulder bone to the other.'
    },
    collarInches: {
      title: 'NECK / COLLAR CIRCUMFERENCE',
      color: '#a855f7',
      image: '/images/styles/guide-neck-collar.jpg',
      tip: 'Wrap tape around the base of your neck where a shirt collar sits, leaving 1 finger of breathing room.'
    },
    kurtiLengthInches: {
      title: 'KURTI / DRESS LENGTH (HPS TO HEM)',
      color: '#0284c7',
      image: '/images/styles/guide-kurti-female.jpg',
      tip: 'Measure from Highest Point of Shoulder (HPS) straight down over bust apex to desired hem: 34–36" Short Kurti, 40–42" Knee Kurti, 44–46" Calf, 52–56" Anarkali/Floor.'
    },
    thighInches: {
      title: 'THIGH CIRCUMFERENCE',
      color: '#38bdf8',
      image: gender === 'FEMALE' ? '/images/styles/guide-thigh-female.jpg' : '/images/styles/guide-thigh-male.jpg',
      tip: 'Measure around the fullest part of your upper thigh approximately 2 inches below the crotch.'
    },
    inseamInches: {
      title: 'INSEAM LENGTH',
      color: '#f43f5e',
      image: '/images/styles/guide-inseam.jpg',
      tip: 'Measure straight down the inner leg from the crotch seam to your ankle bone.'
    },
    heightCm: {
      title: 'FULL HEIGHT & WEIGHT',
      color: '#94a3b8',
      image: '/images/styles/guide-height.jpg',
      tip: 'Stand barefoot flat against a wall and measure straight from top of head to floor in cm.'
    },
    footLengthCm: {
      title: 'FOOT LENGTH (HEEL TO TOE)',
      color: '#38bdf8',
      image: '/images/styles/guide-foot.jpg',
      tip: 'Stand on paper, mark back of heel and tip of longest toe, measure in cm, and add 0.8 cm toe clearance for shoes.'
    }
  };

  const activeGuide = activeZone ? ZONE_GUIDES[String(activeZone)] : null;
  const displayedImage = activeGuide?.image || guideImage;

  const toCm = (inches: number | undefined) =>
    inches !== undefined && !Number.isNaN(inches) ? `${(inches * 2.54).toFixed(1)} cm` : '— cm';

  const hudRow = (
    color: string,
    title: string,
    sub: string,
    key: keyof MemberMeasurements,
    unit: 'in' | 'cm' | 'kg',
    step = 0.5,
    extraField?: React.ReactNode
  ) => {
    const rawVal = value[key];
    const numVal = typeof rawVal === 'number' ? rawVal : undefined;
    const isFocused = activeZone === key;
    return (
      <div
        onClick={() => setActiveZone(key)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: isFocused ? 'rgba(30, 41, 59, 0.98)' : 'rgba(15, 23, 42, 0.86)',
          border: isFocused ? `1px solid ${color}` : '1px solid rgba(51, 65, 85, 0.8)',
          borderLeft: `4px solid ${color}`,
          boxShadow: isFocused ? `0 0 12px ${color}40` : 'none',
          borderRadius: 10,
          padding: '7px 12px',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#f8fafc', letterSpacing: 0.6 }}>
            {title} {isFocused ? '🎯' : ''}
          </div>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.8 }}>
            {sub}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {extraField}
          <div style={{ textAlign: 'right' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <input
                type="number"
                step={step}
                value={rawVal ?? ''}
                onFocus={() => setActiveZone(key)}
                onChange={(e) =>
                  onChange({
                    ...value,
                    [key]: e.target.value === '' ? undefined : Number(e.target.value)
                  })
                }
                style={{
                  width: 68,
                  padding: '4px 6px',
                  borderRadius: 6,
                  border: `1px solid ${color}`,
                  background: '#020617',
                  color: '#ffffff',
                  fontSize: 14,
                  fontWeight: 800,
                  textAlign: 'right'
                }}
              />
              <span style={{ fontSize: 12, fontWeight: 800, color: '#cbd5e1' }}>
                {unit === 'in' ? '"' : unit}
              </span>
            </div>
            {unit === 'in' && (
              <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                {toCm(numVal)}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        padding: 14,
        borderRadius: 16,
        background: 'linear-gradient(145deg, #050a0f 0%, #0b1622 100%)',
        border: '1px solid #1e293b',
        color: '#f8fafc',
        display: 'grid',
        gap: 12
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: '#34d399' }}>
          ● 3D BODY SCAN  •  {gender === 'FEMALE' ? 'FEMALE FIT MODEL' : gender === 'MALE' ? 'MALE FIT MODEL' : 'FIT MODEL'}
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          Click any measurement on the right to zoom &amp; focus the 3D guide
        </div>
      </div>

      {/* Left: Uncropped 3D Guide Image + Clean Below-Image Tip | Right: Dark HUD Rows */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(250px, 320px) 1fr',
          gap: 14,
          alignItems: 'start'
        }}
      >
        <div style={{ display: 'grid', gap: 8 }}>
          <div
            style={{
              position: 'relative',
              borderRadius: 14,
              overflow: 'hidden',
              border: activeGuide ? `1.5px solid ${activeGuide.color}` : '1px solid #1e293b',
              background: '#05080c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <img
              src={displayedImage}
              alt={activeGuide ? activeGuide.title : '3D Body Measurement Guide'}
              style={{
                width: '100%',
                height: 'auto',
                maxHeight: 500,
                objectFit: 'contain',
                display: 'block'
              }}
            />

            {activeGuide?.image && (
              <button
                type="button"
                onClick={() => setActiveZone(null)}
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  background: 'rgba(2, 6, 23, 0.88)',
                  color: '#f8fafc',
                  border: '1px solid #475569',
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                🔍 Full Body View
              </button>
            )}
          </div>

          {/* Measurement Guide Box placed cleanly BELOW image so zero feet/labels are covered */}
          <div
            style={{
              background: 'rgba(2, 6, 23, 0.92)',
              border: `1px solid ${activeGuide ? activeGuide.color : '#334155'}`,
              borderRadius: 10,
              padding: '9px 11px',
              display: 'grid',
              gap: 3
            }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 800, color: activeGuide ? activeGuide.color : '#34d399', letterSpacing: 0.6 }}>
              {activeGuide ? `🎯 ${activeGuide.title}` : '● FULL BODY FIT VIEW'}
            </div>
            <div style={{ fontSize: 11, color: '#e2e8f0', lineHeight: 1.4 }}>
              {activeGuide
                ? activeGuide.tip
                : 'Click Full Bust, Underbust, Hips, Foot Length, or any row on the right to view its dedicated measurement guide.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 7, alignContent: 'start' }}>
          {gender === 'FEMALE' ? (
            <>
              {hudRow('#ec4899', 'FULL BUST', 'CIRCUMFERENCE', 'chestInches', 'in')}
              {hudRow('#a855f7', 'UNDERBUST', 'CIRCUMFERENCE + BRA', 'underbustInches', 'in', 0.5, (
                <input
                  type="text"
                  placeholder="34B"
                  value={String(value.braSize ?? '')}
                  onChange={(e) => onChange({ ...value, braSize: e.target.value })}
                  style={{
                    width: 56,
                    padding: '4px 6px',
                    borderRadius: 6,
                    border: '1px solid #a855f7',
                    background: '#020617',
                    color: '#f472b6',
                    fontSize: 12,
                    fontWeight: 800,
                    textAlign: 'center'
                  }}
                />
              ))}
              {hudRow('#22d3ee', 'WAIST', 'CIRCUMFERENCE', 'waistInches', 'in')}
              {hudRow('#eab308', 'HIPS', 'CIRCUMFERENCE', 'hipInches', 'in')}
              {hudRow('#10b981', 'SHOULDERS', 'LENGTH', 'shoulderInches', 'in')}
              {hudRow('#0284c7', 'KURTI / DRESS', 'LENGTH', 'kurtiLengthInches', 'in')}
              {hudRow('#f43f5e', 'INSEAM', 'LENGTH', 'inseamInches', 'in')}
              {hudRow('#38bdf8', 'THIGH', 'CIRCUMFERENCE', 'thighInches', 'in')}
              {hudRow('#94a3b8', 'HEIGHT & WEIGHT', 'CM / KG', 'heightCm', 'cm', 1, (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="number"
                    step={0.5}
                    placeholder="kg"
                    value={value.weightKg ?? ''}
                    onChange={(e) =>
                      onChange({ ...value, weightKg: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                    style={{
                      width: 50,
                      padding: '4px 6px',
                      borderRadius: 6,
                      border: '1px solid #475569',
                      background: '#020617',
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                      textAlign: 'right'
                    }}
                  />
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>kg</span>
                </div>
              ))}
              {hudRow('#38bdf8', 'FOOT LENGTH', 'HEEL TO TOE (CM)', 'footLengthCm', 'cm', 0.5)}
            </>
          ) : (
            <>
              {hudRow('#ec4899', 'CHEST', 'CIRCUMFERENCE', 'chestInches', 'in')}
              {hudRow('#22d3ee', 'WAIST', 'CIRCUMFERENCE', 'waistInches', 'in')}
              {hudRow('#eab308', 'HIPS', 'CIRCUMFERENCE', 'hipInches', 'in')}
              {hudRow('#f43f5e', 'INSEAM', 'LENGTH', 'inseamInches', 'in')}
              {hudRow('#a855f7', 'NECK / COLLAR', 'CIRCUMFERENCE', 'collarInches', 'in')}
              {hudRow('#10b981', 'SHOULDERS', 'LENGTH', 'shoulderInches', 'in')}
              {hudRow('#38bdf8', 'THIGH', 'CIRCUMFERENCE', 'thighInches', 'in')}
              {hudRow('#94a3b8', 'HEIGHT & WEIGHT', 'CM / KG', 'heightCm', 'cm', 1, (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="number"
                    step={0.5}
                    placeholder="kg"
                    value={value.weightKg ?? ''}
                    onChange={(e) =>
                      onChange({ ...value, weightKg: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                    style={{
                      width: 50,
                      padding: '4px 6px',
                      borderRadius: 6,
                      border: '1px solid #475569',
                      background: '#020617',
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                      textAlign: 'right'
                    }}
                  />
                  <span style={{ fontSize: 10, color: '#94a3b8' }}>kg</span>
                </div>
              ))}
              {hudRow('#38bdf8', 'FOOT LENGTH', 'HEEL TO TOE (CM)', 'footLengthCm', 'cm', 0.5)}
            </>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 8,
              background: 'rgba(15, 23, 42, 0.86)',
              border: '1px solid rgba(51, 65, 85, 0.8)',
              borderRadius: 10,
              padding: '7px 12px'
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 3 }}>
                {gender === 'FEMALE' ? 'TOP / KURTI TAG' : 'SHIRT TAG'}
              </label>
              <input
                type="text"
                value={String(value.shirtTag ?? '')}
                onChange={(e) => onChange({ ...value, shirtTag: e.target.value })}
                style={{
                  width: '100%',
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid #334155',
                  background: '#020617',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#94a3b8', marginBottom: 3 }}>
                T-SHIRT TAG
              </label>
              <input
                type="text"
                value={String(value.tshirtTag ?? '')}
                onChange={(e) => onChange({ ...value, tshirtTag: e.target.value })}
                style={{
                  width: '100%',
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid #334155',
                  background: '#020617',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 700
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  open: boolean;
  session: AuthSession;
  members: FamilyMember[];
  activeMemberId: string;
  onClose: () => void;
  onUpdateSessionUser: (patch: Partial<AuthSession['user']>) => void;
  onMembersChanged: (nextMembers: FamilyMember[]) => void;
  onSelectActiveMember: (member: FamilyMember) => void;
}

export default function ProfileFamilyModal({
  open,
  session,
  members,
  activeMemberId,
  onClose,
  onUpdateSessionUser,
  onMembersChanged,
  onSelectActiveMember
}: Props) {
  const [tab, setTab] = useState<'PROFILE' | 'PASSWORD' | 'FAMILY'>('PROFILE');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const primaryMember =
    members.find((m) => m.id === session.user.memberId) ||
    members.find((m) => m.isPrimaryAccount) ||
    null;

  // Profile state
  const [profName, setProfName] = useState(session.user.name);
  const [profAge, setProfAge] = useState(primaryMember?.age ?? session.user.age ?? 30);
  const [profGender, setProfGender] = useState<Gender>(primaryMember?.gender ?? session.user.gender ?? 'MALE');
  const [profDob, setProfDob] = useState(primaryMember?.dateOfBirth ?? '1995-01-01');
  const [profBlood, setProfBlood] = useState(primaryMember?.bloodGroup ?? '');
  const [profMeas, setProfMeas] = useState<MemberMeasurements>(
    primaryMember?.measurements && Object.keys(primaryMember.measurements).length > 0
      ? primaryMember.measurements
      : defaultMeasurementsForGender(primaryMember?.gender ?? session.user.gender ?? 'MALE', primaryMember?.age ?? 30)
  );

  // Password state
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [newPin, setNewPin] = useState('');

  // Add/Edit Family Member state
  const [memberFormOpen, setMemberFormOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memName, setMemName] = useState('');
  const [memRel, setMemRel] = useState<Relationship>('SON');
  const [memGender, setMemGender] = useState<Gender>('MALE');
  const [memAge, setMemAge] = useState(10);
  const [memDob, setMemDob] = useState('2016-01-01');
  const [memBlood, setMemBlood] = useState('');
  const [memMeas, setMemMeas] = useState<MemberMeasurements>(defaultMeasurementsForGender('MALE', 10));

  useEffect(() => {
    if (!open) return;
    setStatusMsg('');
    setErrorMsg('');
    if (primaryMember) {
      setProfName(primaryMember.name);
      setProfAge(primaryMember.age);
      setProfGender(primaryMember.gender);
      setProfDob(primaryMember.dateOfBirth);
      setProfBlood(primaryMember.bloodGroup || '');
      setProfMeas(
        primaryMember.measurements && Object.keys(primaryMember.measurements).length > 0
          ? primaryMember.measurements
          : defaultMeasurementsForGender(primaryMember.gender, primaryMember.age)
      );
    }
  }, [open, primaryMember]);

  if (!open) return null;

  function syncSizesToLocalStorage(gender: Gender, meas: MemberMeasurements) {
    if (typeof window === 'undefined') return;
    const synced = {
      waistInches: meas.waistInches ?? DEFAULT_PERSONAL_SIZES.waistInches,
      hipInches: meas.hipInches ?? DEFAULT_PERSONAL_SIZES.hipInches,
      inseamInches: meas.inseamInches ?? DEFAULT_PERSONAL_SIZES.inseamInches,
      thighInches: meas.thighInches ?? DEFAULT_PERSONAL_SIZES.thighInches,
      heightCm: meas.heightCm ?? DEFAULT_PERSONAL_SIZES.heightCm,
      chestInches: meas.chestInches ?? DEFAULT_PERSONAL_SIZES.chestInches,
      collarInches: meas.collarInches ?? DEFAULT_PERSONAL_SIZES.collarInches,
      shoulderInches: meas.shoulderInches ?? DEFAULT_PERSONAL_SIZES.shoulderInches,
      shirtTag: meas.shirtTag || DEFAULT_PERSONAL_SIZES.shirtTag,
      tshirtTag: meas.tshirtTag || DEFAULT_PERSONAL_SIZES.tshirtTag,
      gender
    };
    window.localStorage.setItem('pfv_personal_clothing_sizes', JSON.stringify(synced));
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const targetId = primaryMember?.id || session.user.memberId;
      const updated = await createClient(session.token).updateMember(targetId, {
        name: profName.trim(),
        age: Number(profAge),
        gender: profGender,
        dateOfBirth: profDob,
        bloodGroup: profBlood,
        measurements: profMeas
      });
      onUpdateSessionUser({ name: updated.name, gender: updated.gender, age: updated.age });
      const next = members.some((m) => m.id === updated.id)
        ? members.map((m) => (m.id === updated.id ? updated : m))
        : [updated, ...members];
      onMembersChanged(next);
      syncSizesToLocalStorage(updated.gender, profMeas);
      setStatusMsg('Profile details and body measurements saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (newPass !== confirmPass) {
      setErrorMsg('New password and confirm password do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await createClient(session.token).changePassword(
        curPass,
        newPass,
        newPin.trim() || undefined
      );
      setCurPass('');
      setNewPass('');
      setConfirmPass('');
      setNewPin('');
      setStatusMsg(res.message || 'Password updated successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setBusy(false);
    }
  }

  function openAddMember() {
    setEditingMemberId(null);
    setMemName('');
    setMemRel('SON');
    setMemGender('MALE');
    setMemAge(10);
    setMemDob('2016-01-01');
    setMemBlood('');
    setMemMeas(defaultMeasurementsForGender('MALE', 10));
    setMemberFormOpen(true);
    setErrorMsg('');
    setStatusMsg('');
  }

  function openEditMember(m: FamilyMember) {
    setEditingMemberId(m.id);
    setMemName(m.name);
    setMemRel(m.relationship);
    setMemGender(m.gender);
    setMemAge(m.age);
    setMemDob(m.dateOfBirth);
    setMemBlood(m.bloodGroup || '');
    setMemMeas(
      m.measurements && Object.keys(m.measurements).length > 0
        ? m.measurements
        : defaultMeasurementsForGender(m.gender, m.age)
    );
    setMemberFormOpen(true);
    setErrorMsg('');
    setStatusMsg('');
  }

  async function handleSaveMember(e: React.FormEvent) {
    e.preventDefault();
    if (!memName.trim()) {
      setErrorMsg('Member name is required.');
      return;
    }
    setErrorMsg('');
    setStatusMsg('');
    setBusy(true);
    try {
      const client = createClient(session.token);
      if (editingMemberId) {
        const updated = await client.updateMember(editingMemberId, {
          name: memName.trim(),
          relationship: memRel,
          gender: memGender,
          age: Number(memAge),
          dateOfBirth: memDob,
          bloodGroup: memBlood,
          measurements: memMeas
        });
        onMembersChanged(members.map((m) => (m.id === updated.id ? updated : m)));
        setStatusMsg(`Updated ${updated.name} (${updated.relationship}) and body sizes.`);
      } else {
        const created = await client.createMember({
          name: memName.trim(),
          relationship: memRel,
          gender: memGender,
          age: Number(memAge),
          dateOfBirth: memDob,
          bloodGroup: memBlood,
          measurements: memMeas
        });
        onMembersChanged([...members, created]);
        setStatusMsg(`Added ${created.name} (${created.relationship}) with ${created.gender} body sizes.`);
      }
      setMemberFormOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save family member.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteMember(memberId: string) {
    setErrorMsg('');
    setStatusMsg('');
    try {
      await createClient(session.token).deleteMember(memberId);
      onMembersChanged(members.filter((m) => m.id !== memberId));
      setStatusMsg('Family member removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove member.');
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 60
      }}
    >
      <div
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
        {/* Header with Initials Avatar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 17,
                letterSpacing: 0.5
              }}
            >
              {getInitials(session.user.name)}
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 17, color: '#0f172a' }}>{session.user.name}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {session.user.email} • {session.user.role} • {profGender} • {profAge} yrs
              </div>
            </div>
          </div>
          <button className="btn btn-secondary" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
          <button
            className={tab === 'PROFILE' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ padding: '7px 14px', fontSize: 12 }}
            onClick={() => { setTab('PROFILE'); setErrorMsg(''); setStatusMsg(''); }}
          >
            👤 Edit Profile &amp; Body Sizes
          </button>
          <button
            className={tab === 'PASSWORD' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ padding: '7px 14px', fontSize: 12 }}
            onClick={() => { setTab('PASSWORD'); setErrorMsg(''); setStatusMsg(''); }}
          >
            🔒 Change Password &amp; PIN
          </button>
          <button
            className={tab === 'FAMILY' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ padding: '7px 14px', fontSize: 12 }}
            onClick={() => { setTab('FAMILY'); setErrorMsg(''); setStatusMsg(''); }}
          >
            👨‍👩‍👧‍👦 Family Members ({members.length})
          </button>
        </div>

        {errorMsg && (
          <div style={{ padding: '8px 12px', borderRadius: 8, background: '#fee2e2', color: '#991b1b', fontSize: 12, fontWeight: 700 }}>
            ⚠ {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div style={{ padding: '8px 12px', borderRadius: 8, background: '#dcfce7', color: '#166534', fontSize: 12, fontWeight: 700 }}>
            ✓ {statusMsg}
          </div>
        )}

        {/* TAB 1: EDIT PROFILE & MEASUREMENTS */}
        {tab === 'PROFILE' && (
          <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Full Name (First &amp; Last)</label>
                <input className="input" value={profName} onChange={(e) => setProfName(e.target.value)} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Gender</label>
                <select
                  className="input"
                  value={profGender}
                  onChange={(e) => {
                    const g = e.target.value as Gender;
                    setProfGender(g);
                    setProfMeas(defaultMeasurementsForGender(g, profAge));
                  }}
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Age</label>
                <input type="number" min={1} max={120} className="input" value={profAge} onChange={(e) => setProfAge(Number(e.target.value))} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Date of Birth</label>
                <input type="date" className="input" value={profDob} onChange={(e) => setProfDob(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Blood Group</label>
                <input className="input" placeholder="e.g. O+" value={profBlood} onChange={(e) => setProfBlood(e.target.value)} />
              </div>
            </div>

            <MeasurementFields gender={profGender} value={profMeas} onChange={setProfMeas} />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Saving...' : 'Save Profile & Sizes'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: CHANGE PASSWORD & PIN */}
        {tab === 'PASSWORD' && (
          <form onSubmit={handleChangePassword} style={{ display: 'grid', gap: 10, maxWidth: 420 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Current Password</label>
              <input type="password" className="input" value={curPass} onChange={(e) => setCurPass(e.target.value)} required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>New Password</label>
              <input type="password" className="input" minLength={4} value={newPass} onChange={(e) => setNewPass(e.target.value)} required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Confirm New Password</label>
              <input type="password" className="input" minLength={4} value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} required />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>New 4–6 Digit Mobile Unlock PIN (Optional)</label>
              <input type="password" className="input" placeholder="Leave blank to keep existing PIN" value={newPin} onChange={(e) => setNewPin(e.target.value)} />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: FAMILY MEMBERS */}
        {tab === 'FAMILY' && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 12, color: '#475569' }}>
                Add children, husband, wife, father, mother, or siblings with gender-specific body measurements for instant clothing &amp; footwear sizing.
              </div>
              {!memberFormOpen && (
                <button className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} onClick={openAddMember}>
                  + Add Family Member
                </button>
              )}
            </div>

            {memberFormOpen && (
              <form onSubmit={handleSaveMember} style={{ padding: 14, borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1', display: 'grid', gap: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>
                  {editingMemberId ? 'Edit Family Member & Body Sizes' : 'Add Family Member & Body Sizes'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Full Name</label>
                    <input className="input" placeholder="e.g. Aarav / Priya" value={memName} onChange={(e) => setMemName(e.target.value)} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Relationship</label>
                    <select
                      className="input"
                      value={memRel}
                      onChange={(e) => {
                        const rel = e.target.value as Relationship;
                        setMemRel(rel);
                        const match = RELATIONSHIP_OPTIONS.find((r) => r.value === rel);
                        if (match?.defaultGender) {
                          setMemGender(match.defaultGender);
                          setMemMeas(defaultMeasurementsForGender(match.defaultGender, memAge));
                        }
                      }}
                    >
                      {RELATIONSHIP_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Gender</label>
                    <select
                      className="input"
                      value={memGender}
                      onChange={(e) => {
                        const g = e.target.value as Gender;
                        setMemGender(g);
                        setMemMeas(defaultMeasurementsForGender(g, memAge));
                      }}
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Age</label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      className="input"
                      value={memAge}
                      onChange={(e) => {
                        const nextAge = Number(e.target.value);
                        setMemAge(nextAge);
                        setMemMeas(defaultMeasurementsForGender(memGender, nextAge));
                      }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Date of Birth</label>
                    <input type="date" className="input" value={memDob} onChange={(e) => setMemDob(e.target.value)} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Blood Group</label>
                    <input className="input" placeholder="e.g. B+" value={memBlood} onChange={(e) => setMemBlood(e.target.value)} />
                  </div>
                </div>

                <MeasurementFields gender={memGender} value={memMeas} onChange={setMemMeas} />

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setMemberFormOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy ? 'Saving...' : editingMemberId ? 'Save Member & Sizes' : 'Add Member & Sizes'}
                  </button>
                </div>
              </form>
            )}

            <div style={{ display: 'grid', gap: 10 }}>
              {members.map((m) => {
                const isActive = m.id === activeMemberId;
                const ms = m.measurements || {};
                return (
                  <div
                    key={m.id}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      border: isActive ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: isActive ? '#eff6ff' : '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          background: m.gender === 'FEMALE' ? '#db2777' : '#1d4ed8',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: 13
                        }}
                      >
                        {getInitials(m.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14 }}>
                          {m.name} {m.isPrimaryAccount ? '(Primary)' : ''}
                        </div>
                        <div style={{ fontSize: 11, color: '#475569' }}>
                          {m.relationship} • {m.gender} • {m.age} yrs
                          {ms.heightCm ? ` • ${ms.heightCm}cm` : ''}
                          {ms.chestInches ? ` • ${m.gender === 'FEMALE' ? 'Bust' : 'Chest'} ${ms.chestInches}"` : ''}
                          {ms.waistInches ? ` • Waist ${ms.waistInches}"` : ''}
                          {ms.footLengthCm ? ` • Foot ${ms.footLengthCm}cm` : ''}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className={isActive ? 'btn btn-primary' : 'btn btn-secondary'}
                        style={{ padding: '5px 10px', fontSize: 11 }}
                        onClick={() => {
                          syncSizesToLocalStorage(m.gender, m.measurements || defaultMeasurementsForGender(m.gender, m.age));
                          onSelectActiveMember(m);
                          setStatusMsg(`Active sizing profile switched to ${m.name} (${m.gender}, ${m.age} yrs).`);
                        }}
                      >
                        {isActive ? '✓ Active Profile' : 'Use for Sizing'}
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '5px 10px', fontSize: 11 }}
                        onClick={() => openEditMember(m)}
                      >
                        ✏️ Edit
                      </button>
                      {!m.isPrimaryAccount && (
                        <button
                          className="btn btn-danger"
                          style={{ padding: '5px 10px', fontSize: 11 }}
                          onClick={() => void handleDeleteMember(m.id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
