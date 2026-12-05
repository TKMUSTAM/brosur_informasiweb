import { Link } from 'react-router-dom'
import { site } from '../../data/site'
import OptimizedImage from '../ui/OptimizedImage'

/**
 * Logo Resmi KB & TK Mandiri / Internasional Al Mustam.
 */
export function LogoEmblem({ size = 44, light = false }: { size?: number; light?: boolean }) {
  return (
    <OptimizedImage
      src="/images/logo-almustam.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`object-contain select-none ${light ? 'drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)]' : ''}`}
      style={{ width: size, height: size }}
    />
  )
}

export default function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label={`${site.name}: Beranda`}>
      <span className="relative shrink-0">
        <LogoEmblem size={compact ? 38 : 44} light={light} />
      </span>
      <span
        className={`font-heading text-base sm:text-lg font-black tracking-tight transition-colors ${
          light ? 'text-white' : 'text-primary'
        }`}
      >
        {site.shortName}
      </span>
    </Link>
  )
}
