import * as FileSystem from 'expo-file-system/legacy'
import * as ImagePicker from 'expo-image-picker'
import { Platform } from 'react-native'

import { putImage } from './imageStore'

export type PickedImage = { uri: string; width: number; height: number }

const MAX_SIDE = 1600

/** Web: read a File, shrink it so boards stay small enough to store and sync, return a data URI. */
export async function fileToImage(file: Blob): Promise<PickedImage> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('That file is not an image Loom can read.'))
      el.src = url
    })
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * k))
    const h = Math.max(1, Math.round(img.naturalHeight * k))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
    const keepPng = file.type === 'image/png' || file.type === 'image/gif' || file.type === 'image/webp'
    // Kept in IndexedDB, not in the board's JSON, so big boards stay small.
    return { uri: await putImage(canvas.toDataURL(keepPng ? 'image/webp' : 'image/jpeg', 0.86)), width: w, height: h }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Pick one or more photos. On native they are copied into the app's own storage so boards keep them. */
export async function pickImages(): Promise<{ images: PickedImage[]; error?: string }> {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/*'
      input.multiple = true
      input.onchange = async () => {
        try {
          const files = [...(input.files ?? [])]
          resolve({ images: await Promise.all(files.map(fileToImage)) })
        } catch (e) {
          resolve({ images: [], error: e instanceof Error ? e.message : 'Could not read that image.' })
        }
      }
      input.oncancel = () => resolve({ images: [] })
      input.click()
    })
  }

  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) return { images: [], error: 'Allow photo access to add pictures.' }
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsMultipleSelection: true, selectionLimit: 12 })
  if (result.canceled || !result.assets?.length) return { images: [] }

  const dir = `${FileSystem.documentDirectory}loom-images`
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {})
  const images: PickedImage[] = []
  for (const asset of result.assets) {
    let uri = asset.uri
    try {
      const extension = (asset.uri.split('.').pop() ?? 'jpg').split('?')[0]
      const target = `${dir}/${Date.now()}-${images.length}.${extension}`
      await FileSystem.copyAsync({ from: asset.uri, to: target })
      uri = target
    } catch {
      /* keep the cache URI if the copy fails */
    }
    images.push({ uri, width: asset.width || 1200, height: asset.height || 900 })
  }
  return { images }
}
