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

function defaultMeasurementsForGender(gender: Gender, age: number): MemberMeasurements {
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

function MeasurementFields({
  gender,
  value,
  onChange
}: {
  gender: Gender;
  value: MemberMeasurements;
  onChange: (next: MemberMeasurements) => void;
}) {
  const num = (key: keyof MemberMeasurements, label: string, step = 0.5) => (
    <div>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 3 }}>
        {label}
      </label>
      <input
        type="number"
        step={step}
        className="input"
        style={{ padding: '7px 10px', fontSize: 12 }}
        value={value[key] ?? ''}
        onChange={(e) => onChange({ ...value, [key]: e.target.value === '' ? undefined : Number(e.target.value) })}
      />
    </div>
  );

  const txt = (key: keyof MemberMeasurements, label: string, placeholder = '') => (
    <div>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 3 }}>
        {label}
      </label>
      <input
        type="text"
        className="input"
        style={{ padding: '7px 10px', fontSize: 12 }}
        placeholder={placeholder}
        value={String(value[key] ?? '')}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
      />
    </div>
  );

  const guideImage =
    gender === 'FEMALE'
      ? '/images/styles/measurement-3d-female.svg'
      : '/images/styles/measurement-3d-male.svg';

  const rowBox = (
    numBadge: string,
    color: string,
    hint: string,
    fields: React.ReactNode
  ) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '24px 1fr',
        gap: 8,
        alignItems: 'center',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderLeft: `4px solid ${color}`,
        borderRadius: 10,
        padding: '6px 10px'
      }}
    >
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: color,
          color: '#ffffff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 11,
          fontWeight: 800
        }}
      >
        {numBadge}
      </span>
      <div style={{ display: 'grid', gap: 4 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
          {fields}
        </div>
        <div style={{ fontSize: 10.5, color: '#64748b' }}>{hint}</div>
      </div>
    </div>
  );

  return (
    <div style={{ padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1', display: 'grid', gap: 10 }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
        📐 3D Body Measurement Guide &amp; Exact Form ({gender === 'FEMALE' ? 'Female Fit Fields' : gender === 'MALE' ? 'Male Fit Fields' : 'General Fit Fields'})
      </div>

      {/* Left: 3D Full-Body Measurement Figure | Right: Aligned Form Rows */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 260px) 1fr',
          gap: 14,
          alignItems: 'stretch'
        }}
      >
        <div
          style={{
            borderRadius: 12,
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 6
          }}
        >
          <img
            src={guideImage}
            alt={gender === 'FEMALE' ? '3D Female Body Measurement Guide' : '3D Male Body Measurement Guide'}
            style={{ width: '100%', height: 'auto', maxHeight: 580, objectFit: 'contain', display: 'block' }}
          />
        </div>

        <div style={{ display: 'grid', gap: 6, alignContent: 'space-between' }}>
          {gender === 'FEMALE' ? (
            <>
              {rowBox('1', '#be185d', 'Stand barefoot against a wall, top of head to floor', (
                <>
                  {num('heightCm', '1. Height (cm)', 1)}
                  {num('weightKg', 'Weight (kg)', 0.5)}
                </>
              ))}
              {rowBox('2', '#7c3aed', 'Across upper back from left shoulder bone to right', num('shoulderInches', '2. Shoulder (in)'))}
              {rowBox('3', '#be185d', 'Around fullest part of bust over a non-padded bra', num('chestInches', '3. Full Bust (in)'))}
              {rowBox('4', '#dc2626', 'Snug ribcage directly below bust (even band size)', (
                <>
                  {num('underbustInches', '4. Underbust (in)')}
                  {txt('braSize', 'Bra Size', 'e.g. 34B')}
                </>
              ))}
              {rowBox('5', '#d97706', 'Narrowest part of torso just above belly button', num('waistInches', '5. Natural Waist (in)'))}
              {rowBox('6', '#059669', 'Fullest part around hips & seat with feet together', num('hipInches', '6. Hip / Seat (in)'))}
              {rowBox('7', '#0284c7', 'From shoulder seam straight down to knee/calf hem', num('kurtiLengthInches', '7. Kurti / Dress Length (in)'))}
              {rowBox('8', '#16a34a', 'Thigh 2" below crotch; Inseam from crotch to ankle', (
                <>
                  {num('thighInches', '8. Thigh (in)')}
                  {num('inseamInches', 'Inseam (in)')}
                </>
              ))}
              {rowBox('9', '#0f172a', 'Heel to longest toe standing on paper (+0.8cm for shoes)', num('footLengthCm', '9. Foot Length (cm)'))}
            </>
          ) : (
            <>
              {rowBox('1', '#0284c7', 'Stand barefoot against a wall, top of head to floor', (
                <>
                  {num('heightCm', '1. Height (cm)', 1)}
                  {num('weightKg', 'Weight (kg)', 0.5)}
                </>
              ))}
              {rowBox('2', '#dc2626', 'Around base of neck where shirt collar sits + 1 finger ease', num('collarInches', '2. Collar / Neck (in)'))}
              {rowBox('3', '#7c3aed', 'Across upper back from left shoulder bone to right', num('shoulderInches', '3. Shoulder (in)'))}
              {rowBox('4', '#059669', 'Around fullest chest right under armpits, breathing normally', num('chestInches', '4. Chest (in)'))}
              {rowBox('5', '#d97706', 'Natural trouser waist line (~1.5" below navel)', num('waistInches', '5. Waist (in)'))}
              {rowBox('6', '#db2777', 'Fullest part of seat/hips with pockets empty', num('hipInches', '6. Hip / Seat (in)'))}
              {rowBox('7', '#0284c7', 'Widest upper thigh ~2" below crotch', num('thighInches', '7. Thigh (in)'))}
              {rowBox('8', '#16a34a', 'Inner crotch seam straight down to ankle bone', num('inseamInches', '8. Inseam (in)'))}
              {rowBox('9', '#0f172a', 'Heel to longest toe standing on paper (+0.8cm for shoes)', num('footLengthCm', '9. Foot Length (cm)'))}
            </>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '6px 10px' }}>
            {txt('shirtTag', gender === 'FEMALE' ? 'Top / Kurti Size' : 'Shirt Tag', gender === 'FEMALE' ? 'M / 36' : '40 / L')}
            {txt('tshirtTag', 'T-Shirt Tag', 'M / L')}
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
