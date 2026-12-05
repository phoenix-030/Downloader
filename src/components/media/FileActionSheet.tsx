import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Href, useRouter } from 'expo-router';
import { openMediaItem } from '@/utils/navigation';
import * as Sharing from 'expo-sharing';
import {
  FolderInput,
  Info,
  Music,
  Pencil,
  Play,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react-native';
import { MediaItem } from '@/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes } from '@/utils/formatters';
import { useMediaStore } from '@/store/useMediaStore';
import { useAppStore } from '@/store/useAppStore';
import { FileStorageService } from '@/services/FileStorageService';
import { MediaConversionService } from '@/services/MediaConversionService';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

interface FileActionSheetProps {
  item: MediaItem | null;
  onClose: () => void;
}

export function FileActionSheet({ item, onClose }: FileActionSheetProps) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const toggleFavorite = useMediaStore((s) => s.toggleFavorite);
  const renameMedia = useMediaStore((s) => s.renameMedia);
  const deleteMedia = useMediaStore((s) => s.deleteMedia);
  const showToast = useAppStore((s) => s.showToast);

  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!item) return null;

  const handlePlay = () => {
    onClose();
    openMediaItem(router, item);
  };

  const handleShare = async () => {
    onClose();
    try {
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(item.filePath);
      } else {
        await Share.share({ message: item.fileName, url: item.filePath });
      }
    } catch {
      showToast('Unable to share file.', 'error');
    }
  };

  const handleRenameSubmit = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const res = FileStorageService.renameFile(item.filePath, trimmed);
    if (!res.success) {
      showToast(res.error || 'Rename failed.', 'error');
      return;
    }
    await renameMedia(item.id, trimmed, res.newPath);
    setRenaming(false);
    onClose();
    showToast('File renamed', 'success');
  };

  const handleExtractAudio = async () => {
    onClose();
    const res = await MediaConversionService.extractAudioFromVideo(item, 'mp3');
    showToast(res.message, res.success ? 'success' : 'info');
  };

  return (
    <>
      <Modal visible={Boolean(item)} transparent animationType="slide" onRequestClose={onClose}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onClose}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
            <View style={styles.headerRow}>
              <View style={styles.headerInfo}>
                <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
                  {item.fileName}
                </Text>
                <Text style={[styles.fileMeta, { color: colors.textSecondary }]}>
                  {formatBytes(item.fileSize)} • {item.format}
                </Text>
              </View>
              <Pressable onPress={onClose} hitSlop={10}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            {renaming ? (
              <View style={styles.renameBox}>
                <TextInput
                  value={newName}
                  onChangeText={setNewName}
                  autoFocus
                  style={[
                    styles.renameInput,
                    { backgroundColor: colors.secondaryBackground, borderColor: colors.border, color: colors.text },
                  ]}
                />
                <View style={styles.renameBtns}>
                  <Pressable onPress={() => setRenaming(false)} style={styles.renameBtn}>
                    <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleRenameSubmit}
                    style={[styles.renameBtn, { backgroundColor: colors.primary }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.actions}>
                <ActionRow
                  icon={<Play size={19} color={colors.text} />}
                  label="Play / Open"
                  onPress={handlePlay}
                />
                <ActionRow
                  icon={<Share2 size={19} color={colors.text} />}
                  label="Share"
                  onPress={handleShare}
                />
                <ActionRow
                  icon={<Pencil size={19} color={colors.text} />}
                  label="Rename"
                  onPress={() => {
                    setNewName(item.fileName);
                    setRenaming(true);
                  }}
                />
                {item.fileType === 'video' && (
                  <ActionRow
                    icon={<Music size={19} color={colors.secondaryPurple} />}
                    label="Extract Audio (MP3)"
                    onPress={handleExtractAudio}
                  />
                )}
                <ActionRow
                  icon={
                    <Star
                      size={19}
                      color={item.isFavorite ? colors.accentOrange : colors.text}
                      fill={item.isFavorite ? colors.accentOrange : 'transparent'}
                    />
                  }
                  label={item.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                  onPress={async () => {
                    await toggleFavorite(item.id);
                    onClose();
                    showToast(
                      item.isFavorite ? 'Removed from Favorites' : 'Added to Favorites',
                      'success'
                    );
                  }}
                />
                <ActionRow
                  icon={<FolderInput size={19} color={colors.text} />}
                  label={`Folder: ${item.folderName}`}
                  onPress={() => {
                    onClose();
                    router.push({ pathname: '/media/info/[id]', params: { id: item.id } } as Href);
                  }}
                />
                <ActionRow
                  icon={<Info size={19} color={colors.text} />}
                  label="File Info"
                  onPress={() => {
                    onClose();
                    router.push({ pathname: '/media/info/[id]', params: { id: item.id } } as Href);
                  }}
                />
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <ActionRow
                  icon={<Trash2 size={19} color={colors.error} />}
                  label="Delete"
                  destructive
                  onPress={() => setConfirmDelete(true)}
                />
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete File"
        message={`Permanently delete "${item.fileName}" from your device?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          FileStorageService.deleteFile(item.filePath);
          await deleteMedia(item.id);
          onClose();
          showToast('File deleted', 'success');
        }}
      />
    </>
  );
}

function ActionRow({
  icon,
  label,
  onPress,
  destructive = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.actionRow, pressed && { opacity: 0.65 }]}>
      {icon}
      <Text style={[styles.actionLabel, { color: destructive ? colors.error : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    borderTopWidth: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: Spacing.md,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: Spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    marginBottom: Spacing.sm,
  },
  headerInfo: { flex: 1, gap: 2, marginRight: Spacing.md },
  fileName: { ...Typography.bodySemibold },
  fileMeta: { ...Typography.caption },
  actions: { gap: 2 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  actionLabel: { ...Typography.bodyMedium },
  divider: { height: 1, marginVertical: Spacing.xs },
  renameBox: { gap: Spacing.md, paddingVertical: Spacing.md },
  renameInput: {
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    ...Typography.body,
  },
  renameBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.md,
  },
  renameBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.pill,
  },
});
