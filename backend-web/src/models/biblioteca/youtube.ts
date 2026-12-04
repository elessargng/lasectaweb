/** El id (11 caracteres) del vídeo de un enlace de YouTube, o null si no lo lleva. */
export function idVideoYoutube(url: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
}

/** Qué clase de enlace es (normal o de YouTube) y, si es un vídeo, su miniatura. */
export function tipoDeEnlace(url: string): { linkType: 'normal' | 'youtube'; thumbnailUrl?: string } {
  const isYoutube = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(url);
  if (!isYoutube) {
    return { linkType: 'normal' };
  }

  const videoId = idVideoYoutube(url);
  return {
    linkType: 'youtube',
    thumbnailUrl: videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : undefined
  };
}
