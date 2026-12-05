import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Download, Film, Headphones, Image as ImageIcon, ShieldAlert, X } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes, formatDuration } from '@/utils/formatters';
import { GradientButton } from '@/components/common/GradientButton';
import { DownloadQueueService } from '@/services/DownloadQueueService';
import { MediaFormatOption } from '@/types';

export function DownloadOptionsSheet() {
  const media = useAppStore((s) => s.pendingDownloadMedia);
  const setPending = useAppStore((s) => s.setPendingDownloadMedia);
  const showToast = useAppStore((s) => s.showToast);
  const { colors } = useAppTheme();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  if (!media) return null;

  const videoOptions = media.formats.filter((f) => f.mediaType === 'video');
  const audioOptions = media.formats.filter((f) => f.mediaType === 'audio');
  const otherOptions = media.formats.filter(
    (f) => f.mediaType !== 'video' && f.mediaType !== 'audio'
  );

  const selectedOption = media.formats.find((f) => f.id === selectedId) || media.formats[0];

  const handleDownload = async () => {
    if (!selectedOption) return;
    setStarting(true);
    try {
      await DownloadQueueService.enqueue({
        option: selectedOption,
        title: media.title,
        thumbnailUrl: media.thumbnailUrl,
      });
      showToast(`Queued ${media.title}`, 'success');
      setPending(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to start download.',
        'error'
      );
    } finally {
      setStarting(false);
    }
  };

  const renderOptionRow = (opt: MediaFormatOption) => {
    const active = opt.id === selectedOption?.id;
    return (
      <Pressable
        key={opt.id}
        onPress={() => setSelectedId(opt.id)}
        style={[
          styles.optionRow,
          {
            backgroundColor: colors.secondaryBackground,
            borderColor: active ? colors.primary : colors.border,
          },
        ]}
      >
        <View style={styles.optionLeft}>
          <View
            style={[
              styles.radioOuter,
              { borderColor: active ? colors.primary : colors.textMuted },
            ]}
          >
            {active ? (
              <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />
            ) : null}
          </View>
          <Text style={[styles.optionLabel, { color: colors.text }]}>
            {opt.quality} ({opt.format})
          </Text>
        </View>
        <Text style={[styles.optionSize, { color: colors.textSecondary }]}>
          {opt.fileSize ? formatBytes(opt.fileSize) : 'Unknown size'}
        </Text>
      </Pressable>
    );
  };

  return (
    <Modal visible={Boolean(media)} transparent animationType="slide" onRequestClose={() => setPending(null)}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={() => setPending(null)}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Download</Text>
            <Pressable onPress={() => setPending(null)} hitSlop={10}>
              <X size={22} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.previewRow}>
            {media.thumbnailUrl ? (
              <Image source={{ uri: media.thumbnailUrl }} style={styles.thumb} contentFit="cover" />
            ) : (
              <View style={[styles.thumbPlaceholder, { backgroundColor: colors.secondaryBackground }]}>
                <Film size={24} color={colors.primary} />
              </View>
            )}
            <View style={styles.previewMeta}>
              <Text style={[styles.mediaTitle, { color: colors.text }]} numberOfLines={2}>
                {media.title}
              </Text>
              <Text style={[styles.sourceText, { color: colors.textSecondary }]} numberOfLines={1}>
                {media.sourceName}
                {media.durationSeconds ? ` • ${formatDuration(media.durationSeconds)}` : ''}
              </Text>
            </View>
          </View>

          {!media.isAuthorized || media.formats.length === 0 ? (
            <View style={[styles.restrictedBox, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
              <ShieldAlert size={24} color={colors.accentOrange} />
              <Text style={[styles.restrictedTitle, { color: colors.text }]}>
                Download Not Permitted / Unavailable
              </Text>
              <Text style={[styles.restrictedBody, { color: colors.textSecondary }]}>
                {media.restrictionReason ||
                  'No direct downloadable media files were detected on this source.'}
              </Text>
              <GradientButton
                title="Close"
                variant="secondary"
                onPress={() => setPending(null)}
                style={{ marginTop: Spacing.md, width: '100%' }}
              />
            </View>
          ) : (
            <>
              {media.restrictionReason ? (
                <View
                  style={[
                    styles.noticeBanner,
                    { backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                  ]}
                >
                  <ShieldAlert size={16} color={colors.accentOrange} />
                  <Text style={[styles.noticeText, { color: colors.textSecondary }]}>
                    {media.restrictionReason}
                  </Text>
                </View>
              ) : null}
              <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
                {videoOptions.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Film size={16} color={colors.text} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Video</Text>
                    </View>
                    <View style={styles.optionList}>{videoOptions.map(renderOptionRow)}</View>
                  </View>
                )}

                {audioOptions.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <Headphones size={16} color={colors.text} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Audio</Text>
                    </View>
                    <View style={styles.optionList}>{audioOptions.map(renderOptionRow)}</View>
                  </View>
                )}

                {otherOptions.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                      <ImageIcon size={16} color={colors.text} />
                      <Text style={[styles.sectionTitle, { color: colors.text }]}>Media / File</Text>
                    </View>
                    <View style={styles.optionList}>{otherOptions.map(renderOptionRow)}</View>
                  </View>
                )}
              </ScrollView>

              <GradientButton
                title="Download"
                loading={starting}
                onPress={handleDownload}
                icon={<Download size={18} color="#FFFFFF" />}
                style={{ marginTop: Spacing.md }}
              />
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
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
    padding: Spacing.xl,
    maxHeight: '80%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  sheetTitle: {
    ...Typography.h2,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  thumb: {
    width: 84,
    height: 54,
    borderRadius: Radii.md,
  },
  thumbPlaceholder: {
    width: 84,
    height: 54,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: {
    flex: 1,
    gap: 4,
  },
  mediaTitle: {
    ...Typography.bodySemibold,
  },
  sourceText: {
    ...Typography.caption,
  },
  scrollArea: {
    maxHeight: 320,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.bodySemibold,
  },
  optionList: {
    gap: Spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1.5,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: Radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: Radii.pill,
  },
  optionLabel: {
    ...Typography.bodyMedium,
  },
  optionSize: {
    ...Typography.caption,
  },
  restrictedBox: {
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  restrictedTitle: {
    ...Typography.bodySemibold,
    textAlign: 'center',
  },
  restrictedBody: {
    ...Typography.caption,
    textAlign: 'center',
    lineHeight: 19,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  noticeText: {
    ...Typography.small,
    flex: 1,
    lineHeight: 17,
  },
});
