import { ArrowUpRight, Copy, Download, Mail, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { buttonClass } from '../components/ui/buttonClass'
import { ExternalLink } from '../components/ui/ExternalLink'
import { profile, socialLinks } from '../data/profile'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { useModalBehavior } from '../hooks/useModalBehavior'
import { useTranslation } from '../hooks/useTranslation'

/** The post office: same contact data as the Contact section, in a dialog like the project one. */
export function ContactPanel({ onClose }: { onClose: () => void }) {
  const { t, l } = useTranslation()
  const { status, copy } = useCopyToClipboard()
  const panelRef = useRef<HTMLDialogElement>(null)
  useModalBehavior(true, panelRef, onClose)

  const copyLabel = status === 'copied' ? t.contact.copied : status === 'error' ? t.contact.copyFailed : t.contact.copy

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.dialog
        ref={panelRef}
        open
        aria-modal="true"
        aria-labelledby="game-contact-title"
        className="relative m-0 max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-line bg-bg p-6 text-fg shadow-2xl sm:rounded-3xl sm:p-10"
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          aria-label={t.a11y.close}
          className="absolute top-4 right-4 inline-flex size-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:text-fg"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <p className="label-mono mb-3">{t.contact.eyebrow}</p>
        <h2 id="game-contact-title" className="pr-10 text-3xl font-semibold tracking-[-0.03em]">
          {t.contact.title}
        </h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">{t.contact.subtitle}</p>

        <p className="mt-8 text-lg font-medium break-all">{profile.email}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`mailto:${profile.email}`} className={buttonClass('primary')}>
            <Mail size={15} aria-hidden="true" />
            {t.contact.send}
          </a>
          <button type="button" onClick={() => copy(profile.email)} className={buttonClass('secondary')}>
            <Copy size={15} aria-hidden="true" />
            {copyLabel}
          </button>
          <a href={l(profile.resume)} download className={buttonClass('secondary')}>
            <Download size={15} aria-hidden="true" />
            {t.hero.downloadCv}
          </a>
          {socialLinks.map(({ label, href, icon: Icon }) => (
            <ExternalLink key={label} href={href} className={buttonClass('secondary')}>
              <Icon size={15} aria-hidden={true} />
              {label}
              <ArrowUpRight size={14} aria-hidden="true" />
            </ExternalLink>
          ))}
        </div>
        <output className="sr-only" aria-live="polite">
          {status === 'idle' ? '' : copyLabel}
        </output>
      </motion.dialog>
    </div>,
    document.body,
  )
}
