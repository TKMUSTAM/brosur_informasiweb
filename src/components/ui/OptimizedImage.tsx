import type { ImgHTMLAttributes } from 'react'
import { toLocalWebp } from '../../lib/devicePerf'

type OptimizedImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  pictureClassName?: string
}

/**
 * Merender <picture> dengan sumber WebP lokal jika tersedia dan fallback ke format asli,
 * lengkap dengan decoding="async" agar dekode bitmap tidak memblokir main thread.
 */
export default function OptimizedImage({
  src,
  decoding = 'async',
  pictureClassName = 'contents',
  ...rest
}: OptimizedImageProps) {
  const webpSrc = typeof src === 'string' ? toLocalWebp(src) : null

  if (!webpSrc) {
    return <img src={src} decoding={decoding} {...rest} />
  }

  return (
    <picture className={pictureClassName}>
      <source srcSet={webpSrc} type="image/webp" />
      <img src={src} decoding={decoding} {...rest} />
    </picture>
  )
}
