export async function photoJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const photo = new Image()
    await new Promise<void>((resolve, reject) => {
      photo.onload = () => resolve()
      photo.onerror = () => reject(new Error('Format d’image illisible'))
      photo.src = url
    })
    const scale = Math.min(1, 1600 / Math.max(photo.naturalWidth, photo.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale))
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('Image indisponible')
    context.fillStyle = '#FFF'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(photo, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.82)
    return data.slice(data.indexOf(',') + 1)
  } finally {
    URL.revokeObjectURL(url)
  }
}
