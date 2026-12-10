'use client';
// Upload / change / remove one reminder image (Cloudinary, like banners and profile photos). value: the image link or ''.
import { useRef } from 'react';
import { Button, Group, Loader, Text } from '@mantine/core';
import { IconPhotoPlus, IconRefresh, IconTrash } from '@tabler/icons-react';
import { useCloudinaryUpload } from '@/utils/useCloudinaryUpload';

export default function ReminderImagePicker({ value, onChange, disabled = false, emptyText = 'No image yet' }) {
  const input = useRef(null);
  const { upload, uploading } = useCloudinaryUpload();

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same file can be picked again
    if (!file) return;
    try {
      const url = await upload(file);
      if (url) onChange(url);
    } catch (_) {
      /* the upload hook already showed the problem */
    }
  };

  const busy = uploading || disabled;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-800 sm:w-40">
        {uploading ? (
          <Loader size="sm" />
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Reminder image" className="h-full w-full object-contain" />
        ) : (
          <Text size="xs" color="dimmed" align="center" px="xs">{emptyText}</Text>
        )}
      </div>
      <div className="min-w-0">
        <Group spacing={8}>
          <Button size="xs" variant="light" leftIcon={value ? <IconRefresh size={14} /> : <IconPhotoPlus size={14} />} onClick={() => input.current?.click()} disabled={busy}>
            {value ? 'Change image' : 'Upload image'}
          </Button>
          {value && (
            <Button size="xs" variant="subtle" color="red" leftIcon={<IconTrash size={14} />} onClick={() => onChange('')} disabled={busy}>
              Remove
            </Button>
          )}
        </Group>
        <Text size="xs" color="dimmed" mt={6}>JPG or PNG, up to 1 MB.</Text>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
    </div>
  );
}
