import './App.css'
import { config } from './config'
import { t, useLang } from './i18n'
import { contactEmail, selectedProjects } from './profile'

function Arrow() {
  return <svg className="link-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12" /></svg>
}

function App() {
  const [lang, setLang] = useLang()
  const zh = lang === 'zh'
  return (
    <div className="personal-page">
      <header className="site-header">
        <a className="identity" href="/" aria-label={zh ? '奶爸 · 首页' : 'naiba · Home'}><img src={config.avatar} alt="" width="36" height="36" fetchPriority="high" /><span>奶爸 <span className="identity-alias">/ naiba</span></span></a>
        <nav className="header-links" aria-label={zh ? '个人链接' : 'Personal links'}><a href={config.social.github} target="_blank" rel="noopener noreferrer">GitHub<Arrow /></a><a href={config.social.blog} target="_blank" rel="noopener noreferrer">{zh ? '博客' : 'Blog'}<Arrow /></a><button onClick={() => setLang(zh ? 'en' : 'zh')} aria-label={zh ? 'Switch to English' : '切换到中文'}>{zh ? 'EN' : '中文'}</button></nav>
      </header>
      <div className="personal-content">
        <section className="introduction" aria-labelledby="intro-title">
          <h1 id="intro-title">{zh ? '奶爸' : 'naiba'}<span>{zh ? 'naiba' : '奶爸'}</span></h1>
          <p className="intro-description">{zh ? '哪吒监控作者，正在开发 CloudCode。' : 'Creator of Nezha. Building CloudCode.'}</p>
        </section>
        <section className="featured-work" aria-label={zh ? '代表项目' : 'Featured work'}>
          <a className="project-link flagship" href={selectedProjects[0].href} target="_blank" rel="noopener noreferrer">
            <div className="project-heading"><span className="project-label">{zh ? '哪吒监控' : 'NEZHA MONITORING'}</span><Arrow /></div>
            <h2>{zh ? <>从自己的服务器，<br />到社区的监控工具。</> : <>For my own servers.<br />Built with a community.</>}</h2>
            <p>{zh ? '为自己的运维需求而写，与社区一起维护。自托管的服务器监控、服务检查与告警。' : 'Started for my own servers, developed with the community. Self-hosted monitoring, service checks and alerts.'}</p>
            <div className="project-destination"><span>nezhahq / nezha</span><span>{zh ? '开源 · 社区共建' : 'Open source · Community maintained'}</span></div>
          </a>
          <a className="project-link current-project product" href={selectedProjects[1].href} target="_blank" rel="noopener noreferrer">
            <div className="project-heading"><span className="project-label">{zh ? '正在做' : 'CURRENT WORK'}</span><Arrow /></div>
            <h2>CloudCode</h2>
            <p className="project-subtitle">{zh ? '我日常使用的云端 AI 工作台。' : 'The cloud AI workbench I use myself.'}</p>
            <p>{zh ? '在浏览器里使用 AI 编程工具，管理云端会话、工作区和工作流。' : 'AI coding tools in the browser, with cloud sessions, workspaces and workflows.'}</p>
            <div className="project-destination"><span>{zh ? '设计与实现 →' : 'Design & implementation →'}</span><span className="project-category">{zh ? '闭源产品' : 'Closed-source product'}</span></div>
          </a>
        </section>
        <section className="other-work" aria-label={zh ? '其他项目' : 'Other projects'}><h2>{zh ? '也在维护' : 'Also maintaining'}</h2>{selectedProjects.slice(2).map(project => <a className="project-link secondary-project" key={project.href} href={project.href} target="_blank" rel="noopener noreferrer"><span className="secondary-name">{t(project.name, lang)}<Arrow /></span><span>{t(project.compact, lang)}</span></a>)}</section>
        <section className="background-links" aria-label={zh ? '经历与个人链接' : 'Background and links'}>
          <p className="career-background">{zh ? '2016 年开始工作，2020 年开始远程。做过智能硬件、后端与全栈开发，也参与过加密钱包核心功能开发。' : 'Working since 2016; remote since 2020. Smart hardware, backend, full-stack and core cryptocurrency wallet development.'}</p>
          <div className="personal-links"><div className="writing-heading"><a href={config.social.blog} target="_blank" rel="noopener noreferrer">lifelonglearn.ing<Arrow /></a><span>{zh ? '工作、技术和生活记录' : 'Work, technology and life'}</span></div><div className="contact-note"><a href={`mailto:${contactEmail}`}>{contactEmail}<Arrow /></a></div></div>
        </section>
      </div>
      <footer className="site-footer"><span>© {new Date().getFullYear()} naiba</span><span>letshithappen.com</span><a href={config.social.twitter} target="_blank" rel="noopener noreferrer">X / @0xnaiba<Arrow /></a></footer>
    </div>
  )
}

export default App
