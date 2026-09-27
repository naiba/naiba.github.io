import { useEffect, useRef, useState } from 'react'
import './App.css'
import { config } from './config'
import { domains } from 'virtual:domains'
import { useLang, t, type Lang, type BiText } from './i18n'

const GitHubIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
  </svg>
)

const TwitterIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
)

const StarIcon = () => (
  <svg className="star-icon" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
)

function decodeDomain(encoded: string): string {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(encoded), char => char.charCodeAt(0)))
  } catch {
    return encoded
  }
}

function parseDomain(encoded: string) {
  const domain = decodeDomain(encoded)
  const lastDot = domain.lastIndexOf('.')
  return {
    domain,
    name: domain.slice(0, lastDot),
    tld: domain.slice(lastDot),
  }
}

function renderTagline(text: string) {
  return text.split(/<highlight>(.*?)<\/highlight>/).map((part, i) =>
    i % 2 === 1 ? <span key={i} className="tagline-highlight">{part}</span> : part
  )
}

function renderFooter(text: string) {
  return text.split(/<heart \/>/).map((part, i, arr) =>
    i < arr.length - 1 ? (
      <span key={i}>{part}<span className="footer-heart">♥</span></span>
    ) : part
  )
}

function calcYears(startDate: string): number {
  const start = new Date(startDate)
  const now = new Date()
  return Math.ceil((now.getTime() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000))
}

function renderBioText(item: { text: BiText; dynamic?: string }, lang: Lang): string {
  if (item.dynamic && config.startDates[item.dynamic as keyof typeof config.startDates]) {
    const years = calcYears(config.startDates[item.dynamic as keyof typeof config.startDates])
    if (lang === 'zh') {
      return `${t(item.text, lang)}${years}年`
    }
    return `${t(item.text, lang)}${years} at Work`
  }
  return t(item.text, lang)
}

function formatStars(count: number): string {
  if (count >= 1000) {
    return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'k'
  }
  return count.toString()
}

const STARS_CACHE_KEY = 'gh_stars'
const STARS_CACHE_TTL = 60 * 60 * 1000 // 1 hour

function useGitHubStars() {
  const [stars, setStars] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STARS_CACHE_KEY)
      if (raw) {
        const { data, ts } = JSON.parse(raw) as { data: Record<string, number>; ts: number }
        if (Date.now() - ts < STARS_CACHE_TTL) return data
      }
    } catch { /* ignore */ }
    return {}
  })

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STARS_CACHE_KEY)
      if (raw) {
        const { ts } = JSON.parse(raw) as { ts: number }
        if (Date.now() - ts < STARS_CACHE_TTL) return
      }
    } catch { /* ignore */ }

    const fetchStars = async () => {
      const entries = await Promise.all(
        config.projects.map(async (project) => {
          try {
            const res = await fetch(`https://api.github.com/repos/${project.repo}`)
            if (res.ok) {
              const data = await res.json()
              return [project.repo, data.stargazers_count] as const
            }
          } catch { /* ignore */ }
          return null
        })
      )

      const results: Record<string, number> = {}
      for (const entry of entries) {
        if (entry) results[entry[0]] = entry[1]
      }

      if (Object.keys(results).length > 0) {
        setStars(results)
        try {
          localStorage.setItem(STARS_CACHE_KEY, JSON.stringify({ data: results, ts: Date.now() }))
        } catch { /* ignore */ }
      }
    }

    fetchStars()
  }, [])

  return stars
}

function useInteractiveTooltip() {
  const [tapped, setTapped] = useState(false)
  const parentRef = useRef<HTMLSpanElement>(null)
  const tooltipRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!tapped) return
    const handler = (e: MouseEvent | TouchEvent) => {
      if (parentRef.current && !parentRef.current.contains(e.target as Node)) {
        setTapped(false)
      }
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('touchstart', handler, { passive: true })
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('touchstart', handler)
    }
  }, [tapped])

  useEffect(() => {
    const el = tooltipRef.current
    if (!el || !tapped) {
      if (el) el.style.left = ''
      return
    }
    adjustTooltip(el)
  }, [tapped])

  useEffect(() => {
    const parent = parentRef.current
    const tooltip = tooltipRef.current
    if (!parent || !tooltip) return
    const onEnter = () => adjustTooltip(tooltip)
    const onLeave = () => { tooltip.style.left = '' }
    parent.addEventListener('mouseenter', onEnter)
    parent.addEventListener('mouseleave', onLeave)
    return () => {
      parent.removeEventListener('mouseenter', onEnter)
      parent.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return { tapped, toggle: () => setTapped(prev => !prev), tooltipRef, parentRef }
}

function adjustTooltip(el: HTMLSpanElement) {
  const pad = 8
  el.style.left = '50%'
  const rect = el.getBoundingClientRect()
  if (rect.left < pad) {
    el.style.left = `calc(50% + ${pad - rect.left}px)`
  } else if (rect.right > window.innerWidth - pad) {
    el.style.left = `calc(50% - ${rect.right - window.innerWidth + pad}px)`
  }
}

function BioTag({ item, lang }: { item: { icon: string; text: BiText; hover?: BiText; dynamic?: string }; lang: Lang }) {
  const { tapped, toggle, tooltipRef, parentRef } = useInteractiveTooltip()
  const text = renderBioText(item, lang)

  return (
    <span
      ref={parentRef}
      className={`bio-tag ${item.hover ? 'bio-tag-has-tooltip' : ''} ${tapped ? 'bio-tag-tapped' : ''}`}
      onClick={() => item.hover && toggle()}
      onKeyDown={(event) => {
        if (item.hover && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          toggle()
        }
      }}
      role={item.hover ? 'button' : undefined}
      tabIndex={item.hover ? 0 : undefined}
      aria-expanded={item.hover ? tapped : undefined}
    >
      <span className="bio-tag-icon">{item.icon}</span>
      {text}
      {item.hover && (
        <span ref={tooltipRef} className="bio-tooltip">{t(item.hover, lang)}</span>
      )}
    </span>
  )
}

function DomainMore({ lang }: { lang: Lang }) {
  const { tapped, toggle, tooltipRef, parentRef } = useInteractiveTooltip()

  return (
    <span
      ref={parentRef}
      className={`domain-card domain-card-more ${tapped ? 'bio-tag-tapped' : ''}`}
      onClick={toggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          toggle()
        }
      }}
      role="button"
      tabIndex={0}
      aria-expanded={tapped}
    >
      <span className="domain-text">
        <span className="domain-name domain-more-dots">...</span>
      </span>
      <span ref={tooltipRef} className="bio-tooltip">{t(config.domainMore, lang)}</span>
    </span>
  )
}

function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <button
      className="lang-switch"
      onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
      aria-label={lang === 'zh' ? 'Switch to English' : '切换到中文'}
    >
      {lang === 'zh' ? 'EN' : '中'}
    </button>
  )
}

function App() {
  const stars = useGitHubStars()
  const [lang, setLang] = useLang()
  const copy = lang === 'zh' ? {
    navWork: '作品',
    navDomains: '域名',
    eyebrow: '你好，我是奶爸 / NAIBA',
    headlineStart: '在互联网上',
    headlineEnd: '造点东西',
    intro: 'Web3 Builder、开源开发者。喜欢把想法写成代码，也喜欢有趣的域名。',
    explore: '看看我的作品',
    portraitLabel: '一个持续折腾的人',
    portraitNote: 'BUILD · SHIP · REPEAT',
    workIndex: '01 / SELECTED WORK',
    workIntro: '一些正在被使用的想法。',
    domainIndex: '02 / THE COLLECTION',
    domainIntro: '好域名，像好点子一样值得收藏。',
    footerNote: '保持好奇，继续创造。',
    visit: '访问项目',
  } : {
    navWork: 'Work',
    navDomains: 'Domains',
    eyebrow: 'HELLO, I’M NAIBA',
    headlineStart: 'Building things',
    headlineEnd: 'on the internet',
    intro: 'Web3 builder and open source developer. I turn ideas into code and collect interesting domains along the way.',
    explore: 'Explore my work',
    portraitLabel: 'A curious builder',
    portraitNote: 'BUILD · SHIP · REPEAT',
    workIndex: '01 / SELECTED WORK',
    workIntro: 'Ideas out in the world.',
    domainIndex: '02 / THE COLLECTION',
    domainIntro: 'Good domains are ideas worth keeping.',
    footerNote: 'Stay curious. Keep making.',
    visit: 'View project',
  }

  return (
    <div className="page">
      <div className="container">
        <header className="site-header">
          <a className="wordmark" href="#top" aria-label="Naiba, back to top">nb<span>.</span></a>
          <span className="header-descriptor">NAIBA / PERSONAL SPACE</span>
          <nav className="header-nav" aria-label={lang === 'zh' ? '主导航' : 'Main navigation'}>
            <a href="#work">{copy.navWork}</a>
            <a href="#domains">{copy.navDomains}</a>
            <LangSwitch lang={lang} setLang={setLang} />
          </nav>
        </header>

        <section className="hero" id="top">
          <div className="hero-copy">
            <div className="hero-eyebrow"><span className="signal-dot" />{copy.eyebrow}</div>
            <h1 className="hero-title">
              <span>{copy.headlineStart}</span>
              <span className="hero-title-accent">{copy.headlineEnd}<span className="title-period">.</span></span>
            </h1>
            <p className="hero-intro">{copy.intro}</p>
            <div className="hero-actions">
              <a className="primary-link" href="#work">{copy.explore}<span aria-hidden="true">↗</span></a>
              <a className="text-link" href={config.social.blog} target="_blank" rel="noopener noreferrer">{t(config.blogLabel, lang)} <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div className="hero-art" aria-label={copy.portraitLabel}>
            <div className="art-topline"><span>NAIBA ®</span><span>001 / 001</span></div>
            <div className="portrait-frame">
              <img src={config.avatar} alt={`${config.nameEn} avatar`} width={550} height={550} className="avatar" />
            </div>
            <div className="art-bottomline"><span>{copy.portraitLabel}</span><span aria-hidden="true">↗</span></div>
            <span className="art-sticker" aria-hidden="true">{copy.portraitNote}</span>
          </div>
        </section>

        <section className="identity-bar" aria-label={lang === 'zh' ? '个人信息与社交链接' : 'About and social links'}>
          <div className="bio-tags">
            {config.bio.map((item, i) => (
              <BioTag key={i} item={item} lang={lang} />
            ))}
          </div>
          <div className="social-links">
            {config.social.github && (
              <a href={config.social.github} target="_blank" rel="noopener noreferrer" className="social-link" aria-label="GitHub"><GitHubIcon /></a>
            )}
            {config.social.twitter && (
              <a href={config.social.twitter} target="_blank" rel="noopener noreferrer" className="social-link" aria-label="X / Twitter"><TwitterIcon /></a>
            )}
          </div>
        </section>

        {config.projects.length > 0 && (
          <section className="work-section" id="work">
            <div className="section-heading">
              <div>
                <span className="section-index">{copy.workIndex}</span>
                <h2>{t(config.sections.projects, lang).replace(/^\S+\s/, '')}<span className="heading-period">.</span></h2>
              </div>
              <p>{copy.workIntro}</p>
            </div>
            <div className="projects-grid">
              {config.projects.map((project, index) => (
                <a
                  key={project.repo}
                  href={`https://github.com/${project.repo}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-card"
                  aria-label={`${t(project.name, lang)} — ${copy.visit}`}
                >
                  <div className="project-topline">
                    <span className="project-number">/ {String(index + 1).padStart(2, '0')}</span>
                    <span className="project-arrow" aria-hidden="true">↗</span>
                  </div>
                  <div className="project-main">
                    <span className="project-icon" aria-hidden="true">{project.icon}</span>
                    <h3 className="project-name">{t(project.name, lang)}</h3>
                    <p className="project-desc">{t(project.desc, lang)}</p>
                  </div>
                  <div className="project-meta">
                    <span>{project.language}</span>
                    {stars[project.repo] != null && <span className="project-star"><StarIcon /> {formatStars(stars[project.repo])}</span>}
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {domains.length > 0 && (
          <section className="domains-section" id="domains">
            <div className="section-heading domains-heading">
              <div>
                <span className="section-index">{copy.domainIndex}</span>
                <h2>{t(config.sections.domains, lang).replace(/^\S+\s/, '')}<span className="heading-period">.</span></h2>
              </div>
              <p>{copy.domainIntro}</p>
            </div>
            <div className="domains-grid">
              {domains.map((encoded) => {
                const { domain, name, tld } = parseDomain(encoded)
                return (
                  <a
                    key={encoded}
                    href={`http://${domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="domain-card"
                    aria-label={`Visit ${domain}`}
                  >
                    <span className="domain-text">
                      <span className="domain-name">{name}</span>
                      <span className="domain-tld">{tld}</span>
                    </span>
                    <span className="domain-arrow" aria-hidden="true">↗</span>
                  </a>
                )
              })}
              <DomainMore lang={lang} />
            </div>
          </section>
        )}

        <footer className="footer">
          <div className="footer-top"><span className="footer-mark">nb<span>.</span></span><p>{copy.footerNote}</p><a href="#top" aria-label={lang === 'zh' ? '返回顶部' : 'Back to top'}>↑</a></div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} {config.nameEn}</span><span>{renderTagline(t(config.tagline, lang))}</span><span>{renderFooter(t(config.footer, lang))}</span></div>
        </footer>
      </div>
    </div>
  )
}

export default App
