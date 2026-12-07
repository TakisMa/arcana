import {COVER_MAX_SIDE, fitWithin} from '@/domain/campaigns'

/** The natural size of an image file, read by the browser. */
export function readImageSize(file) {
	return new Promise((resolve, reject) => {
		const url = URL.createObjectURL(file)
		const image = new Image()
		image.onload = () => {
			URL.revokeObjectURL(url)
			resolve({width: image.naturalWidth, height: image.naturalHeight})
		}
		image.onerror = () => {
			URL.revokeObjectURL(url)
			reject(new Error('This file could not be read as an image.'))
		}
		image.src = url
	})
}

/** A cover no larger than it needs to be. Small images and GIFs (which may be animated) are kept as they are. */
export async function optimizeCover(file) {
	if (file.type === 'image/gif') return file
	const size = await readImageSize(file)
	if (Math.max(size.width, size.height) <= COVER_MAX_SIDE) return file
	const {width, height} = fitWithin(size, COVER_MAX_SIDE)
	const bitmap = await createImageBitmap(file, {resizeWidth: width, resizeHeight: height, resizeQuality: 'high'})
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	canvas.getContext('2d').drawImage(bitmap, 0, 0)
	bitmap.close()
	const blob = await new Promise(resolve => canvas.toBlob(resolve, file.type, 0.9))
	return blob ? new File([blob], file.name, {type: blob.type}) : file
}
