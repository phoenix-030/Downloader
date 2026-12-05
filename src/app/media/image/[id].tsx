import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import {
  ArrowLeft,
  Heart,
  Info,
  MoreVertical,
  Share2,
  Trash2,
} from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useMediaStore } from '@/store/useMediaStore';
import { useAppStore } from '@/store/useAppStore';
import { FileStorageService } from '@/services/FileStorageService';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FileActionSheet } from '@/components/media/FileActionSheet';
import { Spacing, Typography } from '@/theme/tokens';

export default function ImageViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const item = useMediaStore((s) => s.items.find((i) => i.id === id));
  const toggleFavorite = useMediaStore((s) => s.toggleFavorite);
  const deleteMedia = useMediaStore((s) => s.deleteMedia);
  const showToast = useAppStore((s) => s.showToast);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!item) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#000' }]}>
        <Pressable onPress={() => router.back()} style={styles.header}>
          <ArrowLeft size={22} color="#FFF" />
        </Pressable>
        <View style={styles.center}>
          <Text style={{ color: '#A5A5B8' }}>Image not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <ArrowLeft size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {item.fileName}
        </Text>
        <Pressable onPress={() => setSheetOpen(true)} hitSlop={10}>
          <MoreVertical size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.zoomContainer}
        maximumZoomScale={4}
        minimumZoomScale={1}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <Image source={{ uri: item.filePath }} style={styles.image} contentFit="contain" />
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          onPress={async () => {
            try {
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(item.filePath);
              }
            } catch {
              showToast('Unable to share image.', 'error');
            }
          }}
          hitSlop={10}
        >
          <Share2 size={22} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => toggleFavorite(item.id)} hitSlop={10}>
          <Heart
            size={22}
            color={item.isFavorite ? colors.accentOrange : '#FFFFFF'}
            fill={item.isFavorite ? colors.accentOrange : 'transparent'}
          />
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: '/media/info/[id]', params: { id: item.id } } as Href)}
          hitSlop={10}
        >
          <Info size={22} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => setConfirmDelete(true)} hitSlop={10}>
          <Trash2 size={22} color={colors.error} />
        </Pressable>
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete Image"
        message={`Delete "${item.fileName}" permanently?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          FileStorageService.deleteFile(item.filePath);
          await deleteMedia(item.id);
          router.back();
        }}
      />

      <FileActionSheet item={sheetOpen ? item : null} onClose={() => setSheetOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080812', justifyContent: 'space-between' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: { ...Typography.bodySemibold, color: '#FFFFFF', flex: 1 },
  zoomContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
    minHeight: 420,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
});
