import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const slides = [
    {
      title: "1. Uploader un fichier",
      description: "Sélectionnez un fichier depuis votre ordinateur. Notre système le chiffre automatiquement.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 3v12m0 0-3-3m3 3 3-3M5 21h14" />
          <path d="M5 15h14" />
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        </svg>
      ),
      details: "Votre fichier est chiffré côté client avec une clé unique, jamais exposée au serveur."
    },
    {
      title: "2. Chiffrement automatique",
      description: "Le fichier est chiffré avec un chiffrement hybride et en utilisant un serveur Vault. Vos données sont protégées même sur nos serveurs.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          <circle cx="12" cy="16" r="1.5" />
          <path d="M12 17.5V19" />
        </svg>
      ),
      details: "Chiffrement de bout en bout : personne ne peut lire vos fichiers sans votre clé."
    },
    {
      title: "3. Partager en toute sécurité",
      description: "Partagez vos fichiers avec d'autres utilisateurs grâce au chiffrement RSA.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <polyline points="16 6 12 2 8 6" />
          <line x1="12" y1="2" x2="12" y2="15" />
          <path d="M8 11v4" />
          <path d="M12 11v4" />
          <path d="M16 11v4" />
        </svg>
      ),
      details: "Partage sécurisé avec contrôle des permissions et expiration automatique."
    },
    {
      title: "4. Télécharger et suppression",
      description: "Vous pouvez télécharger vos fichiers et ça sera déchiffré automatiquement grâce au serveur Vault utilisé, et vous pouvez même supprimer vos fichiers uploadés.",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
          <path d="M6 5h12" />
          <path d="M9 2h6" />
        </svg>
      ),
      details: "Seule la personne autorisée peut déchiffrer et accéder au contenu."
    }
  ];

  const techStack = [
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      ),
      label: "AES-256",
      title: "Chiffrement symétrique",
      description: "Chaque fichier est chiffré avec AES-256-GCM, l'algorithme le plus robuste du marché. Intégrité garantie, performance maximale.",
      color: "tech-blue"
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <ellipse cx="12" cy="5" rx="9" ry="3"/>
          <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
          <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
        </svg>
      ),
      label: "RSA",
      title: "Chiffrement asymétrique",
      description: "Les clés AES sont encapsulées avec RSA. Seul le destinataire autorisé possède la clé privée pour déchiffrer.",
      color: "tech-orange"
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      ),
      label: "Vault",
      title: "Stockage sécurisé des clés",
      description: "Toutes les clés cryptographiques sont isolées dans un vault chiffré. Aucune clé n'est jamais exposée en clair sur le serveur.",
      color: "tech-green"
    },
    {
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
          <line x1="12" y1="22.08" x2="12" y2="12"/>
        </svg>
      ),
      label: "Hybride",
      title: "Architecture hybride",
      description: "Combinaison optimale AES + RSA : rapidité du chiffrement symétrique avec la sécurité du partage asymétrique. Le meilleur des deux mondes.",
      color: "tech-purple"
    }
  ];

  const teamMembers = [
    { initials: "AL", name: "Amokrane Anais Lina" },
    { initials: "MB", name: "Boubakir Mouna" },
    { initials: "BR", name: "Bouleam Racha" },
    { initials: "HA", name: "Hedibel Amira" },
    { initials: "LM", name: "Lettat Melissa" },
  ];

  const nextSlide = () => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    setTimeout(() => setIsAnimating(false), 500);
  };

  const prevSlide = () => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    setTimeout(() => setIsAnimating(false), 500);
  };

  useEffect(() => {
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="homepage">

      {/* ===== NAVBAR ===== */}
      <nav className="home-navbar">
        <div className="nav-container">
          <div className="nav-logo">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            <span>Crypto_SSI</span>
          </div>
          <div className="nav-links">
            <Link to="/login" className="nav-link login-link">Se connecter</Link>
            <Link to="/register" className="nav-link register-link">S'inscrire</Link>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <div className="hero-section">
        <div className="hero-wave-top"></div>
        <div className="hero-wave-bottom"></div>
        <div className="hero-content">
          <div className="hero-left">
            <p className="hero-eyebrow">SECURE CLOUD DRIVE.<sup>™</sup></p>
            <h1 className="hero-title">
              Stocker et<br />Partager avec vos amis vos,{' '}
              <span className="highlight">fichiers.</span>
            </h1>
            <div className="hero-features">
              <div className="hero-feature"><span className="feature-dot"></span><span>Gestion de fichiers sécurisé</span></div>
              <div className="hero-feature"><span className="feature-dot"></span><span>Gestion des utilisateurs</span></div>
              <div className="hero-feature"><span className="feature-dot"></span><span>Gestion de stockage</span></div>
            </div>
            <Link to="/register" className="hero-cta">Commencer</Link>
          </div>
          <div className="hero-right">
            <div className="hero-illustration">
              <div className="illus-circle-outer">
                <div className="illus-circle-mid">
                  <div className="illus-circle-inner">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                  </div>
                </div>
              </div>
              <div className="illus-arrow">
                <svg viewBox="0 0 60 100" fill="none">
                  <polyline points="10,90 30,10 50,90" stroke="#f97316" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  <polyline points="20,40 30,10 40,40" stroke="#f97316" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                </svg>
              </div>
              <div className="illus-people">
                <div className="person person-1"><div className="person-head"></div><div className="person-body"></div></div>
                <div className="person person-2"><div className="person-head"></div><div className="person-body person-body-tall"></div><div className="person-laptop"></div></div>
                <div className="person person-3"><div className="person-head"></div><div className="person-body"></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== CAROUSEL ===== */}
      <div className="carousel-section">
        <div className="container">
          <h2 className="section-title">Comment utiliser Notre Drive SSI ?</h2>
          <p className="section-subtitle">Découvrez en 4 étapes comment notre plateforme stocke vos données</p>
          <div className="carousel-container">
            <button className="carousel-btn prev" onClick={prevSlide}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <div className={`carousel-slide ${isAnimating ? 'animating' : ''}`}>
              <div className="slide-icon">
                {slides[currentSlide].icon}
              </div>
              <h3 className="slide-title">{slides[currentSlide].title}</h3>
              <p className="slide-description">{slides[currentSlide].description}</p>
              <div className="slide-details">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{slides[currentSlide].details}</span>
              </div>
            </div>
            <button className="carousel-btn next" onClick={nextSlide}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
          <div className="carousel-dots">
            {slides.map((_, index) => (
              <button key={index} className={`dot ${index === currentSlide ? 'active' : ''}`} onClick={() => setCurrentSlide(index)} />
            ))}
          </div>
        </div>
      </div>

      {/* ===== TECH SECTION ===== */}
      <div className="tech-section">
        <div className="tech-bg-dots"></div>
        <div className="container">
          <div className="tech-header">
            <span className="tech-badge">Notre Architecture cryptographique</span>
            <h2 className="tech-title">Une sécurité de niveau militaire,<br /><span className="tech-title-accent">conçue pour vos données.</span></h2>
            <p className="tech-subtitle">Crypto_SSI repose sur un chiffrement hybride éprouvé — combinant la rapidité d'AES avec la robustesse de RSA, le tout protégé par un vault sécurisé.</p>
          </div>
          <div className="tech-grid">
            {techStack.map((tech, i) => (
              <div className={`tech-card ${tech.color}`} key={i}>
                <div className="tech-card-icon">{tech.icon}</div>
                <div className="tech-card-label">{tech.label}</div>
                <h3 className="tech-card-title">{tech.title}</h3>
                <p className="tech-card-desc">{tech.description}</p>
              </div>
            ))}
          </div>
          <div className="tech-flow">
            <div className="flow-step">
              <div className="flow-icon flow-icon-file">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
                  <polyline points="13 2 13 9 20 9"/>
                </svg>
              </div>
              <span>Fichier</span>
            </div>
            <div className="flow-arrow">→</div>
            <div className="flow-step">
              <div className="flow-icon flow-icon-aes">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="11" width="18" height="11" rx="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <span>AES-256</span>
            </div>
            <div className="flow-arrow">→</div>
            <div className="flow-step">
              <div className="flow-icon flow-icon-vault">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <ellipse cx="12" cy="5" rx="9" ry="3"/>
                  <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
                  <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
                </svg>
              </div>
              <span>Vault</span>
            </div>
            <div className="flow-arrow">→</div>
            <div className="flow-step">
              <div className="flow-icon flow-icon-rsa">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              </div>
              <span>RSA</span>
            </div>
            <div className="flow-arrow">→</div>
            <div className="flow-step">
              <div className="flow-icon flow-icon-done">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  <polyline points="9 12 11 14 15 10"/>
                </svg>
              </div>
              <span>Sécurisé</span>
            </div>
          </div>
          <div className="tech-cta-row">
            <Link to="/register" className="tech-cta-btn">
              Créer mon compte sécurisé
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12"/>
                <polyline points="12 5 19 12 12 19"/>
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* ===== FOOTER ===== */}
      <footer className="home-footer">
        <div className="footer-animated-bar"></div>

        <div className="footer-top">
          <div className="footer-grid">

            {/* Colonne Brand */}
            <div>
              <div className="footer-brand-logo">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
                <span className="footer-brand-name">Crypto_SSI</span>
              </div>
              <p className="footer-brand-desc">
                Plateforme de partage de fichiers chiffrés de bout en bout.
              </p>
            </div>

            {/* Colonne Navigation */}
            <div>
              <p className="footer-col-title">Navigation</p>
              <ul className="footer-links">
                <li><Link to="/"><span className="link-dot"></span>Accueil</Link></li>
                <li><Link to="/login"><span className="link-dot"></span>Se connecter</Link></li>
                <li><Link to="/register"><span className="link-dot"></span>S'inscrire</Link></li>
                <li><Link to="/dashboard"><span className="link-dot"></span>Dashboard</Link></li>
              </ul>
            </div>

            {/* Colonne Sécurité */}
            <div>
              <p className="footer-col-title">Sécurité</p>
              <ul className="footer-links">
                <li><a href="#"><span className="link-dot"></span>AES-256</a></li>
                <li><a href="#"><span className="link-dot"></span>RSA</a></li>
                <li><a href="#"><span className="link-dot"></span>Vault</a></li>
                <li><a href="#"><span className="link-dot"></span>Chiffrement hybride</a></li>
              </ul>
            </div>

            {/* Colonne Équipe */}
            <div>
              <p className="footer-col-title">Équipe</p>
              <div className="team-list">
                {teamMembers.map(({ initials, name }) => (
                  <div className="team-item" key={name}>
                    <div className="team-avatar">{initials}</div>
                    <span className="team-name">{name}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Barre de bas */}
        <div className="footer-bottom">
          <div className="footer-bottom-inner">
            <p className="footer-copyright">
              © <span className="year-badge">2026</span>{' '}
              <span>Crypto_SSI</span>
              <span className="footer-divider-dot"></span>
              Tous droits réservés
              <span className="footer-divider-dot"></span>
              Section <span>SSI M1</span>
            </p>
            <p className="footer-university">
              <strong>USTHB</strong> — Université des Sciences et de la Technologie Houari Boumediene
            </p>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default HomePage;