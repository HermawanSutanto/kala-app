import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Trash2, UserPlus } from 'lucide-react-native';

import { GlassModalSheet } from '@/components/glass/GlassModalSheet';
import { GlassSurface } from '@/components/glass/GlassSurface';
import { FilterChip } from '@/components/ui/FilterChip';
import { KalaTextInput } from '@/components/ui/KalaTextInput';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatDayMonthShort } from '@/utils/date.utils';
import { generateUuid } from '@/utils/id.utils';
import type { SpaceMember } from '@/types/domain.types';

export function MembersModal() {
  const visible = useAppStore((s) => s.membersModalOpen);
  const activeSpaceId = useAppStore((s) => s.activeSpaceId);

  if (!visible) return null;

  return <MembersModalContent key={activeSpaceId} />;
}

function MembersModalContent() {
  const setVisible = useAppStore((s) => s.setMembersModalOpen);
  const activeSpace = useAppStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]
  );
  const saveSpaceMembers = useAppStore((s) => s.saveSpaceMembers);
  const showToast = useAppStore((s) => s.showToast);
  const { colors, spaceTheme, fonts } = useAppTheme();

  const [draftMembers, setDraftMembers] = useState<SpaceMember[]>(
    () => activeSpace?.members ?? []
  );
  const [newName, setNewName] = useState('');
  const [newBirthdayIso, setNewBirthdayIso] = useState('');
  const [newRole, setNewRole] = useState<SpaceMember['role']>(
    activeSpace?.type === 'couple'
      ? 'Pasangan'
      : activeSpace?.type === 'personal'
        ? 'Pemilik'
        : 'Anggota'
  );
  const [saving, setSaving] = useState(false);

  if (!activeSpace) return null;

  const canAddMore = draftMembers.length < activeSpace.memberCap;

  const handleAddMember = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      showToast('Isi nama anggota terlebih dahulu');
      return;
    }
    if (!canAddMore) {
      showToast(`Batas maksimal ${activeSpace.memberCap} anggota untuk Space ini`);
      return;
    }

    const cleanBday = newBirthdayIso.trim();
    if (cleanBday && !/^\d{4}-\d{2}-\d{2}$/.test(cleanBday)) {
      showToast('Format tanggal lahir harus YYYY-MM-DD (misal 2000-04-14)');
      return;
    }

    setDraftMembers((prev) => [
      ...prev,
      {
        id: generateUuid(),
        name: trimmed,
        role: newRole,
        birthdayIso: cleanBday || null,
        birthdayLabel: cleanBday ? formatDayMonthShort(cleanBday) : null,
      },
    ]);
    setNewName('');
    setNewBirthdayIso('');
  };

  const handleUpdateBirthday = (id: string, bdayRaw: string) => {
    setDraftMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              birthdayIso: bdayRaw,
              birthdayLabel: /^\d{4}-\d{2}-\d{2}$/.test(bdayRaw)
                ? formatDayMonthShort(bdayRaw)
                : m.birthdayLabel,
            }
          : m
      )
    );
  };

  const handleSaveAll = async () => {
    for (const m of draftMembers) {
      if (m.birthdayIso && !/^\d{4}-\d{2}-\d{2}$/.test(m.birthdayIso.trim())) {
        showToast(`Format tanggal lahir ${m.name} harus YYYY-MM-DD`);
        return;
      }
    }
    setSaving(true);
    try {
      await saveSpaceMembers(draftMembers);
    } finally {
      setSaving(false);
    }
  };

  const availableRoles: SpaceMember['role'][] =
    activeSpace.type === 'couple'
      ? ['Pasangan', 'Pemilik']
      : ['Anggota', 'Admin', 'Pemilik'];

  return (
    <GlassModalSheet
      visible
      onClose={() => setVisible(false)}
      title="Anggota & Ulang Tahun"
      subtitle={`${activeSpace.name} · ${draftMembers.length}/${activeSpace.memberCap} anggota lokal`}
    >
      <View style={styles.list}>
        {draftMembers.map((member, idx) => (
          <GlassSurface key={member.id} variant="card" style={styles.memberCard}>
            <View style={styles.memberTop}>
              <KalaTextInput
                previewLabel={`Nama Anggota #${idx + 1}`}
                value={member.name}
                onChangeText={(txt) =>
                  setDraftMembers((prev) =>
                    prev.map((m) => (m.id === member.id ? { ...m, name: txt } : m))
                  )
                }
                maxLength={24}
                placeholder="Nama anggota"
                placeholderTextColor={colors.tertiary}
                style={[styles.nameInput, { color: colors.ink, fontFamily: fonts.bold }]}
              />
              <Text style={[styles.rolePill, { backgroundColor: spaceTheme.tint, color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
                {member.role}
              </Text>
              {idx > 0 ? (
                <Pressable
                  onPress={() =>
                    setDraftMembers((prev) => prev.filter((m) => m.id !== member.id))
                  }
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Trash2 size={15} color="#DC2626" />
                </Pressable>
              ) : null}
            </View>
            <KalaTextInput
              previewLabel={`Tanggal Lahir ${member.name || `#${idx + 1}`}`}
              value={member.birthdayIso ?? ''}
              onChangeText={(txt) => handleUpdateBirthday(member.id, txt)}
              maxLength={10}
              placeholder="Tanggal lahir YYYY-MM-DD (opsional)"
              placeholderTextColor={colors.tertiary}
              style={[
                styles.bdayInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.glassBorder,
                  color: colors.ink,
                  fontFamily: fonts.medium,
                },
              ]}
            />
          </GlassSurface>
        ))}
      </View>

      {canAddMore ? (
        <GlassSurface variant="card" style={styles.addCard}>
          <View style={styles.addHead}>
            <UserPlus size={14} color={spaceTheme.accent} />
            <Text style={[styles.addTitle, { color: colors.ink, fontFamily: fonts.bold }]}>
              Tambah Anggota Lokal
            </Text>
          </View>
          <KalaTextInput
            previewLabel="Nama Anggota Baru"
            value={newName}
            onChangeText={setNewName}
            maxLength={24}
            placeholder="Nama anggota baru..."
            placeholderTextColor={colors.tertiary}
            style={[
              styles.bdayInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.glassBorder,
                color: colors.ink,
                fontFamily: fonts.medium,
              },
            ]}
          />
          <KalaTextInput
            previewLabel="Tanggal Lahir Baru (YYYY-MM-DD)"
            value={newBirthdayIso}
            onChangeText={setNewBirthdayIso}
            maxLength={10}
            placeholder="Ulang tahun YYYY-MM-DD (misal 2001-08-17)"
            placeholderTextColor={colors.tertiary}
            style={[
              styles.bdayInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.glassBorder,
                color: colors.ink,
                fontFamily: fonts.medium,
              },
            ]}
          />
          <View style={styles.roleRow}>
            {availableRoles.map((r) => (
              <FilterChip
                key={r}
                label={r}
                active={newRole === r}
                compact
                onPress={() => setNewRole(r)}
              />
            ))}
          </View>
          <Pressable
            onPress={handleAddMember}
            style={[styles.addBtn, { backgroundColor: spaceTheme.tint }]}
          >
            <Text style={[styles.addBtnText, { color: spaceTheme.tintInk, fontFamily: fonts.bold }]}>
              + Tambah ke Daftar
            </Text>
          </Pressable>
        </GlassSurface>
      ) : null}

      <Pressable
        onPress={() => void handleSaveAll()}
        disabled={saving}
        style={[styles.saveBtn, { backgroundColor: spaceTheme.accent }]}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={[styles.saveBtnText, { fontFamily: fonts.bold }]}>
            Simpan Anggota & Sinkronkan Ulang Tahun
          </Text>
        )}
      </Pressable>
    </GlassModalSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
    marginBottom: 12,
  },
  memberCard: {
    padding: 12,
  },
  memberTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  nameInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 2,
  },
  rolePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 10.5,
  },
  bdayInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12.5,
    marginBottom: 6,
  },
  addCard: {
    padding: 12,
    marginBottom: 14,
  },
  addHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  addTitle: {
    fontSize: 13,
  },
  roleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 6,
  },
  addBtn: {
    borderRadius: 999,
    paddingVertical: 9,
    alignItems: 'center',
    marginTop: 4,
  },
  addBtnText: {
    fontSize: 12.5,
  },
  saveBtn: {
    borderRadius: 999,
    paddingVertical: 13.5,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
  },
});
