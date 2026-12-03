import { showToast } from './Toast'

export function ShareButtons({ title, url }: { title: string; url: string }) {
  const shareUrl = encodeURIComponent(url)
  const shareText = encodeURIComponent(title)
  const links = [
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`, icon: '📘' },
    { name: 'X', href: `https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`, icon: '𝕏' },
    { name: 'WhatsApp', href: `https://wa.me/?text=${shareText}%20${shareUrl}`, icon: '💬' },
    { name: 'Telegram', href: `https://t.me/share/url?url=${shareUrl}&text=${shareText}`, icon: '✈️' },
  ]

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      showToast('লিংক কপি হয়েছে')
    } catch {
      showToast('লিংক কপি করা যায়নি', 'error')
    }
  }

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
      } catch {
        /* user cancelled — ignore */
      }
    } else {
      copyLink()
    }
  }

  return (
    <div className="share-buttons" aria-label="শেয়ার করুন">
      <span className="share-label">শেয়ার করুন:</span>
      {links.map((l) => (
        <a key={l.name} href={l.href} target="_blank" rel="noopener noreferrer" className="share-btn" title={l.name} aria-label={`${l.name}-এ শেয়ার করুন`}>
          {l.icon}
        </a>
      ))}
      <button type="button" className="share-btn" onClick={copyLink} title="লিংক কপি করুন" aria-label="লিংক কপি করুন">
        🔗
      </button>
      <button type="button" className="share-btn" onClick={nativeShare} title="শেয়ার করুন" aria-label="শেয়ার করুন">
        📤
      </button>
    </div>
  )
}
