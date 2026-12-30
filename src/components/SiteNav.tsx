export function SiteNav() {
  const isHome = window.location.pathname === '/'

  function homeHref(anchor: string) {
    return isHome ? anchor : `/${anchor}`
  }

  return (
    <header className="site-header">
      <div className="site-nav-shell">
        <a className="site-brand" href={homeHref('#top')}>Home</a>
        <nav className="site-nav-links" aria-label="Main navigation">
          <a href={homeHref('#about')}>About</a>
          <a href="/works" aria-current={window.location.pathname.replace(/\/$/, '') === '/works' ? 'page' : undefined}>Works</a>
          <a href="/tools" aria-current={window.location.pathname.replace(/\/$/, '') === '/tools' ? 'page' : undefined}>Tools</a>
          <a href={homeHref('#skills')}>Skills</a>
        </nav>
        <a className="nav-cta" href="mailto:firzenfu@gmail.com">Let's talk</a>
      </div>
    </header>
  )
}
