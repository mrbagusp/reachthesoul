// Shared landing/pricing styles + chrome (nav, footer) for reachthesoul public pages.
// Bilingual spans use .rts-en / .rts-id, toggled by :root[data-rtslang].

export const LANDING_STYLES = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --navy: #0F1B2D;
      --navy-light: #1A2942;
      --navy-lighter: #243B5C;
      --teal: #2DD4BF;
      --teal-dark: #14B8A6;
      --gold: #F59E0B;
      --white: #FFFFFF;
      --off-white: #F8FAFC;
      --gray-100: #F1F5F9;
      --gray-200: #E2E8F0;
      --gray-300: #CBD5E1;
      --gray-400: #94A3B8;
      --gray-500: #64748B;
      --gray-600: #475569;
      --gray-700: #334155;
      --gray-800: #1E293B;
      --red-soft: #FEE2E2;
      --red: #EF4444;
      --font-display: 'DM Serif Display', Georgia, serif;
      --font-body: 'DM Sans', system-ui, sans-serif;
    }

    html { scroll-behavior: smooth; }
    body { font-family: var(--font-body); color: var(--gray-700); background: var(--white); line-height: 1.7; -webkit-font-smoothing: antialiased; }
    a { color: inherit; text-decoration: none; }
    img { max-width: 100%; display: block; }

    /* ── UTILITY ── */
    .container { max-width: 1120px; margin: 0 auto; padding: 0 24px; }
    .btn { display: inline-flex; align-items: center; gap: 8px; padding: 14px 28px; border-radius: 10px; font-weight: 600; font-size: 15px; font-family: var(--font-body); border: none; cursor: pointer; transition: all 0.2s; }
    .btn-primary { background: var(--teal); color: var(--navy); }
    .btn-primary:hover { background: var(--teal-dark); transform: translateY(-1px); box-shadow: 0 8px 25px rgba(45,212,191,0.3); }
    .btn-outline { background: transparent; color: var(--navy); border: 1.5px solid var(--gray-300); }
    .btn-outline:hover { border-color: var(--teal); color: var(--teal); }
    .btn-dark { background: var(--navy); color: var(--white); }
    .btn-dark:hover { background: var(--navy-light); transform: translateY(-1px); box-shadow: 0 8px 25px rgba(15,27,45,0.3); }
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 100px; font-size: 12px; font-weight: 600; letter-spacing: 0.5px; }

    /* ── NAV ── */
    nav { position: fixed; top: 0; left: 0; right: 0; z-index: 100; padding: 16px 0; transition: all 0.3s; }
    nav.scrolled { background: rgba(255,255,255,0.95); backdrop-filter: blur(12px); border-bottom: 1px solid var(--gray-200); }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; }
    .nav-logo { display: flex; align-items: center; gap: 10px; }
    .nav-logo-icon { width: 36px; height: 36px; background: var(--navy-light); border-radius: 10px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
    .nav-logo-icon::before { content: ''; position: absolute; left: 6px; top: 25%; bottom: 25%; width: 3px; background: var(--teal); border-radius: 2px; }
    .nav-logo-icon span { font-family: var(--font-body); font-weight: 700; font-size: 12px; color: var(--white); letter-spacing: 0.5px; margin-left: 2px; }
    .nav-logo-text { font-family: var(--font-display); font-size: 18px; color: var(--navy); }
    .nav-links { display: flex; align-items: center; gap: 32px; }
    .nav-links a { color: var(--gray-600); font-size: 14px; font-weight: 500; transition: color 0.2s; }
    .nav-links a:hover { color: var(--navy); }
    .nav-cta { display: flex; gap: 10px; align-items: center; }
    .nav-cta .btn { padding: 10px 20px; font-size: 13px; }
    @media (max-width: 768px) { .nav-links { display: none; } }

    /* ── HERO ── */
    .hero { background: linear-gradient(165deg, #FFFFFF 0%, #F4FBFA 55%, #EAF7F5 100%); padding: 160px 0 100px; position: relative; overflow: hidden; }
    .hero::before { content: ''; position: absolute; top: -50%; right: -20%; width: 800px; height: 800px; background: radial-gradient(circle, rgba(45,212,191,0.12) 0%, transparent 70%); pointer-events: none; }
    .hero::after { content: ''; position: absolute; bottom: -30%; left: -10%; width: 600px; height: 600px; background: radial-gradient(circle, rgba(245,158,11,0.06) 0%, transparent 70%); pointer-events: none; }
    .hero-content { position: relative; z-index: 2; max-width: 720px; }
    .hero .badge { background: rgba(45,212,191,0.15); color: var(--teal); border: 1px solid rgba(45,212,191,0.25); margin-bottom: 28px; }
    .hero .badge-primary { background: var(--teal); color: var(--navy); border: none; font-size: 14px; font-weight: 800; letter-spacing: 0.4px; padding: 10px 20px; box-shadow: 0 4px 14px rgba(45,212,191,0.35); }
    .hero h1 { font-family: var(--font-display); font-size: clamp(36px, 5.5vw, 64px); color: var(--navy); line-height: 1.15; margin-bottom: 24px; }
    .hero h1 em { font-style: normal; color: var(--teal-dark); }
    .hero .tagline { font-size: 14px; color: var(--teal-dark); font-weight: 600; letter-spacing: 0.3px; margin-bottom: 12px; }
    .hero p.sub { font-size: 18px; color: var(--gray-600); line-height: 1.7; margin-bottom: 36px; max-width: 560px; }
    .hero-buttons { display: flex; gap: 12px; flex-wrap: wrap; }
    .hero-stats { display: flex; gap: 48px; margin-top: 64px; padding-top: 40px; border-top: 1px solid var(--gray-200); }
    .hero-stat { text-align: left; }
    .hero-stat .num { font-family: var(--font-display); font-size: 36px; color: var(--teal-dark); }
    .hero-stat .label { font-size: 13px; color: var(--gray-500); margin-top: 4px; }
    @media (max-width: 640px) { .hero-stats { gap: 24px; } .hero-stat .num { font-size: 28px; } }

    /* ── CHANNELS STRIP ── */
    .channels { background: linear-gradient(135deg, #1E3A5F 0%, #24466E 100%); padding: 48px 0 52px; border-top: none; }
    .channels-label { text-align: center; font-size: 12px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; color: rgba(255,255,255,0.4); margin-bottom: 28px; }
    .channels-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; max-width: 900px; margin: 0 auto; }
    .channel-chip { display: inline-flex; align-items: center; gap: 9px; padding: 11px 18px; border-radius: 100px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: rgba(255,255,255,0.9); font-size: 14px; font-weight: 600; transition: all 0.2s; }
    .channel-chip:hover { background: rgba(45,212,191,0.12); border-color: rgba(45,212,191,0.35); transform: translateY(-2px); }
    .channel-chip svg { width: 18px; height: 18px; flex-shrink: 0; }
    .channel-chip .soon { font-size: 10px; font-weight: 700; letter-spacing: 0.5px; color: var(--navy); background: var(--gold); padding: 2px 6px; border-radius: 5px; margin-left: 2px; }
    .channels-builtfor { text-align: center; font-size: 14px; color: rgba(255,255,255,0.55); max-width: 640px; margin: 28px auto 0; line-height: 1.6; }
    .channels-builtfor strong { color: rgba(255,255,255,0.8); font-weight: 600; }
    @media (max-width: 640px) { .channel-chip { font-size: 13px; padding: 9px 14px; } .channels-grid { gap: 10px; } }

    /* ── PAIN SECTION ── */
    .pain { padding: 100px 0; background: var(--off-white); }
    .pain-header { text-align: center; max-width: 640px; margin: 0 auto 60px; }
    .pain-header h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 42px); color: var(--navy); line-height: 1.2; margin-bottom: 16px; }
    .pain-header p { font-size: 16px; color: var(--gray-500); }
    .pain-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; }
    .pain-card { background: var(--white); border-radius: 16px; padding: 32px; border: 1px solid var(--gray-200); position: relative; overflow: hidden; }
    .pain-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: var(--red); opacity: 0.6; }
    .pain-card .icon { width: 48px; height: 48px; background: var(--red-soft); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; font-size: 22px; }
    .pain-card h3 { font-family: var(--font-display); font-size: 20px; color: var(--navy); margin-bottom: 8px; }
    .pain-card p { font-size: 14px; color: var(--gray-500); line-height: 1.7; }
    .pain-card .stat { font-family: var(--font-display); font-size: 32px; color: var(--red); margin-bottom: 4px; }

    /* ── SOLUTION ── */
    .solution { padding: 100px 0; background: var(--white); }
    .solution-header { text-align: center; max-width: 640px; margin: 0 auto 60px; }
    .solution-header .badge { background: rgba(45,212,191,0.1); color: var(--teal-dark); border: 1px solid rgba(45,212,191,0.2); margin-bottom: 20px; }
    .solution-header h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 42px); color: var(--navy); line-height: 1.2; margin-bottom: 16px; }
    .solution-header p { font-size: 16px; color: var(--gray-500); }
    .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; }
    .feature-card { padding: 32px; border-radius: 16px; border: 1px solid var(--gray-200); transition: all 0.3s; }
    .feature-card:hover { border-color: var(--teal); box-shadow: 0 8px 30px rgba(45,212,191,0.08); transform: translateY(-2px); }
    .feature-card .icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; font-size: 22px; }
    .feature-card h3 { font-family: var(--font-display); font-size: 20px; color: var(--navy); margin-bottom: 8px; }
    .feature-card p { font-size: 14px; color: var(--gray-500); line-height: 1.7; }
    .fc-teal .icon { background: rgba(45,212,191,0.1); }
    .fc-gold .icon { background: rgba(245,158,11,0.1); }
    .fc-blue .icon { background: rgba(59,130,246,0.1); }
    .fc-purple .icon { background: rgba(139,92,246,0.1); }
    .fc-green .icon { background: rgba(16,185,129,0.1); }
    .fc-orange .icon { background: rgba(249,115,22,0.1); }

    /* ── HOW IT WORKS ── */
    .how { padding: 100px 0; background: var(--navy); color: var(--white); }
    .how-header { text-align: center; max-width: 640px; margin: 0 auto 60px; }
    .how-header h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 42px); line-height: 1.2; margin-bottom: 16px; }
    .how-header p { font-size: 16px; color: rgba(255,255,255,0.5); }
    .how-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 32px; counter-reset: step; }
    .how-step { text-align: center; counter-increment: step; }
    .how-step::before { content: counter(step); display: flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 16px; background: rgba(45,212,191,0.15); color: var(--teal); font-family: var(--font-display); font-size: 24px; margin: 0 auto 20px; }
    .how-step h3 { font-family: var(--font-display); font-size: 20px; margin-bottom: 8px; }
    .how-step p { font-size: 14px; color: rgba(255,255,255,0.5); line-height: 1.7; }

    /* ── SCENARIO ── */
    .scenario { padding: 100px 0; background: var(--off-white); }
    .scenario-header { text-align: center; max-width: 640px; margin: 0 auto 60px; }
    .scenario-header h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 42px); color: var(--navy); line-height: 1.2; margin-bottom: 16px; }
    .scenario-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px; }
    .scenario-card { background: var(--white); border-radius: 16px; padding: 32px; border: 1px solid var(--gray-200); }
    .scenario-card .time { font-size: 12px; font-weight: 600; color: var(--gray-400); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; }
    .scenario-card h3 { font-family: var(--font-display); font-size: 18px; color: var(--navy); margin-bottom: 12px; }
    .scenario-card p { font-size: 14px; color: var(--gray-500); line-height: 1.7; }
    .scenario-card .result { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--gray-200); display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--teal-dark); }
    .scenario-card .result svg { width: 16px; height: 16px; fill: var(--teal-dark); }

    /* ── PRICING ── */
    .pricing { padding: 100px 0; background: var(--white); }
    .pricing-header { text-align: center; max-width: 640px; margin: 0 auto 20px; }
    .founding-badge { display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(135deg, #0F1B2D, #1A2942); color: #2DD4BF; font-size: 12px; font-weight: 700; padding: 8px 20px; border-radius: 100px; margin-bottom: 16px; letter-spacing: 0.5px; }
    .founding-badge svg { width: 14px; height: 14px; fill: currentColor; }
    .founding-notice { max-width: 580px; margin: 0 auto 48px; background: linear-gradient(135deg, rgba(45,212,191,0.06), rgba(45,212,191,0.02)); border: 1px solid rgba(45,212,191,0.15); border-radius: 12px; padding: 16px 24px; text-align: center; }
    .founding-notice p { font-size: 13px; color: var(--gray-600); line-height: 1.6; margin: 0; }
    .founding-notice strong { color: var(--navy); }
    .founding-notice em { color: var(--teal-dark); font-style: normal; font-weight: 600; }
    .future-price { font-size: 11px; color: var(--gray-400); text-decoration: line-through; margin-left: 6px; font-family: var(--font-body); font-weight: 400; }
    .price-card ul li.feat-fee { color: var(--gray-500); font-size: 12px; }
    .price-card ul li.feat-fee::before { content: '+'; color: var(--gray-400); }
    .wa-fee-note { max-width: 760px; margin: 28px auto 0; text-align: center; font-size: 12px; line-height: 1.7; color: var(--gray-500); }
    .wa-fee-note a { color: var(--teal-dark); text-decoration: underline; }
    .ministry-note { max-width: 620px; margin: 40px auto 0; text-align: center; padding: 24px 28px; background: linear-gradient(135deg, rgba(45,212,191,0.06), rgba(45,212,191,0.02)); border: 1px solid rgba(45,212,191,0.18); border-radius: 14px; }
    .ministry-note p { font-size: 14px; color: var(--gray-600); line-height: 1.7; margin: 0 0 16px; }
    .ministry-note-contacts { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
    .ministry-contact { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--teal-dark); text-decoration: none; padding: 8px 16px; border: 1px solid rgba(45,212,191,0.3); border-radius: 100px; transition: background 0.2s; }
    .ministry-contact:hover { background: rgba(45,212,191,0.08); }
    .ministry-contact svg { flex-shrink: 0; }
    .pricing-header h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 42px); color: var(--navy); line-height: 1.2; margin-bottom: 16px; }
    .pricing-header p { font-size: 16px; color: var(--gray-500); }
    .pricing-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; max-width: 960px; margin: 0 auto; }
    .price-card { border-radius: 16px; padding: 28px; border: 1.5px solid var(--gray-200); position: relative; }
    .price-card.popular { border-color: var(--teal); background: linear-gradient(180deg, rgba(45,212,191,0.03), transparent); }
    .price-card.popular::before { content: 'MOST POPULAR'; position: absolute; top: -1px; left: 50%; transform: translateX(-50%); background: var(--teal); color: var(--navy); font-size: 10px; font-weight: 700; padding: 4px 14px; border-radius: 0 0 8px 8px; letter-spacing: 0.5px; }
    .price-card h3 { font-family: var(--font-display); font-size: 22px; color: var(--navy); margin-bottom: 4px; }
    .price-card .amount { font-family: var(--font-display); font-size: 36px; color: var(--navy); margin: 12px 0 4px; }
    .price-card .amount span { font-size: 14px; font-family: var(--font-body); color: var(--gray-400); font-weight: 400; }
    .price-card .desc { font-size: 13px; color: var(--gray-500); margin-bottom: 20px; }
    .price-card ul { list-style: none; margin-bottom: 24px; }
    .price-card ul li { font-size: 13px; color: var(--gray-600); padding: 5px 0; padding-left: 22px; position: relative; }
    .price-card ul li::before { content: '✓'; position: absolute; left: 0; color: var(--teal-dark); font-weight: 700; }
    .price-card ul li.feat-escalation { background: linear-gradient(135deg, rgba(45,212,191,0.1), rgba(45,212,191,0.04)); border: 1px solid rgba(45,212,191,0.25); border-radius: 8px; padding: 8px 10px 8px 22px; margin: 6px 0; color: #0F8A74; font-weight: 700; font-size: 12px; line-height: 1.4; }
    .price-card ul li.feat-escalation::before { content: '⚡'; color: #D97706; }
    .price-card ul li.feat-locked { color: #aaa; font-style: italic; font-size: 12px; }
    .price-card ul li.feat-locked::before { content: '🔒'; }
    .price-card .btn { width: 100%; justify-content: center; padding: 12px; font-size: 14px; }

    /* ── CTA ── */
    .cta { padding: 100px 0; background: linear-gradient(165deg, var(--navy), var(--navy-lighter)); text-align: center; position: relative; overflow: hidden; }
    .cta::before { content: ''; position: absolute; top: 50%; left: 50%; width: 600px; height: 600px; transform: translate(-50%,-50%); background: radial-gradient(circle, rgba(45,212,191,0.1), transparent 70%); pointer-events: none; }
    .cta h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 48px); color: var(--white); line-height: 1.2; margin-bottom: 16px; position: relative; z-index: 2; }
    .cta p { font-size: 18px; color: rgba(255,255,255,0.5); margin-bottom: 36px; position: relative; z-index: 2; max-width: 480px; margin-left: auto; margin-right: auto; }
    .cta .btn { position: relative; z-index: 2; }

    /* ── FOOTER ── */
    footer { background: var(--gray-800); padding: 48px 0 24px; }
    .footer-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 40px; flex-wrap: wrap; margin-bottom: 32px; }
    .footer-brand { max-width: 280px; }
    .footer-brand .logo { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
    .footer-brand .logo-icon { width: 32px; height: 32px; background: var(--navy-light); border-radius: 8px; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
    .footer-brand .logo-icon::before { content: ''; position: absolute; left: 5px; top: 25%; bottom: 25%; width: 2px; background: var(--teal); border-radius: 2px; }
    .footer-brand .logo-icon span { font-family: var(--font-body); font-weight: 700; font-size: 10px; color: var(--white); letter-spacing: 0.5px; margin-left: 1px; }
    .footer-brand .logo-text { font-family: var(--font-display); font-size: 16px; color: var(--white); }
    .footer-brand p { font-size: 13px; color: var(--gray-400); line-height: 1.7; }
    .footer-links { display: flex; gap: 40px; flex-wrap: wrap; }
    .traditions { margin-top: 48px; text-align: center; padding: 28px 24px; border: 1px solid var(--gray-200); border-radius: 16px; background: linear-gradient(180deg, rgba(45,212,191,0.04), transparent); }
    .traditions h3 { font-family: var(--font-display); font-size: 22px; color: var(--navy); margin-bottom: 6px; }
    .traditions p { font-size: 14px; color: var(--gray-500); margin: 0 auto 16px; max-width: 560px; }
    .tradition-tags { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
    .tradition-tags span { font-size: 12px; font-weight: 600; color: var(--navy); background: var(--white); border: 1px solid var(--gray-200); border-radius: 999px; padding: 6px 12px; }
    .footer-links h4 { font-size: 12px; font-weight: 600; color: var(--gray-400); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; }
    .footer-links a { display: block; font-size: 13px; color: var(--gray-400); padding: 4px 0; transition: color 0.2s; }
    .footer-links a:hover { color: var(--white); }
    .footer-bottom { border-top: 1px solid rgba(255,255,255,0.08); padding-top: 20px; text-align: center; }
    .footer-bottom p { font-size: 12px; color: var(--gray-500); }
    @media (max-width: 640px) { .footer-links { gap: 24px; } .footer-top { flex-direction: column; } }

    /* ── CONTACT ── */
    .contact { padding: 100px 0; background: var(--white); }
    .contact-inner { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: start; }
    .contact-text h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 38px); color: var(--navy); line-height: 1.2; margin-bottom: 16px; }
    .contact-text p { font-size: 15px; color: var(--gray-500); line-height: 1.7; margin-bottom: 28px; }
    .contact-channels { display: flex; flex-direction: column; gap: 12px; }
    .contact-card { display: flex; align-items: center; gap: 14px; padding: 16px 20px; border-radius: 12px; border: 1.5px solid var(--gray-200); transition: all 0.2s; cursor: pointer; }
    .contact-card:hover { border-color: var(--teal); box-shadow: 0 4px 16px rgba(45,212,191,0.1); transform: translateY(-1px); }
    .contact-icon { width: 44px; height: 44px; border-radius: 11px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .contact-card div { flex: 1; }
    .contact-card strong { display: block; font-size: 14px; color: var(--navy); }
    .contact-card span { font-size: 12px; color: var(--gray-400); }
    .contact-card .arrow { color: var(--gray-300); flex-shrink: 0; transition: all 0.2s; }
    .contact-card:hover .arrow { color: var(--teal); transform: translateX(3px); }
    .contact-faq h3 { font-family: var(--font-display); font-size: 22px; color: var(--navy); margin-bottom: 16px; }
    .contact-faq details { border-bottom: 1px solid var(--gray-200); }
    .contact-faq summary { padding: 16px 0; font-size: 14px; font-weight: 600; color: var(--navy); cursor: pointer; list-style: none; display: flex; justify-content: space-between; align-items: center; }
    .contact-faq summary::after { content: '+'; font-size: 20px; color: var(--gray-400); font-weight: 300; transition: transform 0.2s; }
    .contact-faq details[open] summary::after { content: '−'; color: var(--teal); }
    .contact-faq details p { padding: 0 0 16px; font-size: 13px; color: var(--gray-500); line-height: 1.7; }
    @media (max-width: 768px) { .contact-inner { grid-template-columns: 1fr; gap: 40px; } }

    /* ── FLOATING WHATSAPP ── */
    .wa-float { position: fixed; bottom: 24px; right: 24px; z-index: 999; display: flex; align-items: center; gap: 10px; background: #25D366; color: white; padding: 12px 20px 12px 14px; border-radius: 50px; box-shadow: 0 4px 20px rgba(37,211,102,0.4); transition: all 0.3s; text-decoration: none; }
    .wa-float:hover { transform: translateY(-2px); box-shadow: 0 6px 28px rgba(37,211,102,0.5); }
    .wa-float-label { font-size: 14px; font-weight: 600; font-family: var(--font-body); }
    @media (max-width: 640px) { .wa-float { padding: 14px; border-radius: 50%; } .wa-float-label { display: none; } }

    /* ── DASHBOARD PREVIEW ── */
    .dash { padding: 100px 0; background: var(--navy); color: var(--white); overflow: hidden; }
    .dash-header { text-align: center; max-width: 680px; margin: 0 auto 50px; }
    .dash-header .badge { background: rgba(45,212,191,0.12); color: var(--teal); border: 1px solid rgba(45,212,191,0.25); margin-bottom: 18px; }
    .dash-header h2 { font-family: var(--font-display); font-size: clamp(28px, 4vw, 42px); line-height: 1.2; margin-bottom: 14px; }
    .dash-header p { font-size: 16px; color: rgba(255,255,255,0.5); }
    .dash-vp { max-width: 1000px; margin: 0 auto; }
    .dash-track { display: flex; gap: 24px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; padding: 4px 2px 10px; scrollbar-width: none; }
    .dash-track::-webkit-scrollbar { display: none; }
    .dash-slide { scroll-snap-align: center; flex: 0 0 100%; max-width: 100%; }
    .dash-browser { background: #0E1626; border: 1px solid var(--navy-lighter); border-radius: 16px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }
    .dash-bar { display: flex; align-items: center; gap: 7px; padding: 11px 14px; background: #141E31; border-bottom: 1px solid var(--navy-lighter); }
    .dash-tdot { width: 11px; height: 11px; border-radius: 50%; }
    .dash-url { margin-left: 12px; font-size: 12px; color: rgba(255,255,255,0.4); background: #0B1220; border: 1px solid var(--navy-lighter); border-radius: 7px; padding: 4px 12px; flex: 1; max-width: 340px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .dash-imgwrap { position: relative; cursor: zoom-in; background: #0B1220; }
    .dash-imgwrap img { width: 100%; display: block; }
    .dash-zoom { position: absolute; top: 12px; right: 12px; background: rgba(10,18,32,0.85); border: 1px solid var(--navy-lighter); color: rgba(255,255,255,0.8); font-size: 11px; font-weight: 600; padding: 5px 11px; border-radius: 20px; pointer-events: none; }
    .dash-cap { text-align: center; margin-top: 18px; }
    .dash-cap h3 { font-family: var(--font-display); font-size: 19px; margin-bottom: 5px; }
    .dash-cap p { font-size: 13.5px; color: rgba(255,255,255,0.5); margin: 0; }
    .dash-ctrls { display: flex; align-items: center; justify-content: center; gap: 16px; margin-top: 26px; }
    .dash-btn { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--navy-lighter); background: #0E1626; color: rgba(255,255,255,0.8); font-size: 19px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.15s; }
    .dash-btn:hover { border-color: var(--teal); color: var(--teal); }
    .dash-dots { display: flex; gap: 7px; }
    .dash-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--navy-lighter); border: none; cursor: pointer; padding: 0; transition: all 0.2s; }
    .dash-dot.on { background: var(--teal); width: 24px; border-radius: 5px; }
    .dash-lb { position: fixed; inset: 0; background: rgba(3,7,14,0.92); z-index: 9999; display: none; align-items: center; justify-content: center; padding: 28px; cursor: zoom-out; }
    .dash-lb.show { display: flex; }
    .dash-lb img { max-width: 96vw; max-height: 92vh; border-radius: 10px; border: 1px solid var(--navy-lighter); box-shadow: 0 30px 80px rgba(0,0,0,0.6); }
    .dash-lb-x { position: absolute; top: 20px; right: 26px; color: rgba(255,255,255,0.8); font-size: 30px; line-height: 1; cursor: pointer; background: none; border: none; }

    /* ── ANIMATIONS ── */
    /* Default: fully visible (so content shows even if JS/observer fails).
       Animation only kicks in when JS marks <html class="rts-anim">. */
    .fade-up { opacity: 1; transform: none; transition: all 0.6s ease-out; }
    html.rts-anim .fade-up { opacity: 0; transform: translateY(30px); }
    html.rts-anim .fade-up.visible { opacity: 1; transform: translateY(0); }
    .fade-up:nth-child(2) { transition-delay: 0.1s; }
    .fade-up:nth-child(3) { transition-delay: 0.2s; }
    .fade-up:nth-child(4) { transition-delay: 0.3s; }
    .fade-up:nth-child(5) { transition-delay: 0.35s; }
    .fade-up:nth-child(6) { transition-delay: 0.4s; }

    /* ── Bilingual: show only the active language ──
       Use display:contents so the span never changes layout — its child
       flows exactly as if the wrapper weren't there. Default = English. */
    .rts-en { display: contents; }
    .rts-id { display: none; }
    :root[data-rtslang="id"] .rts-en { display: none; }
    :root[data-rtslang="id"] .rts-id { display: contents; }
    /* language toggle */
    .lang-toggle { display: inline-flex; border: 1px solid var(--gray-200); border-radius: 999px; overflow: hidden; margin-left: 8px; }
    .lang-toggle button { background: transparent; border: none; padding: 6px 12px; font-size: 13px; font-weight: 600; color: var(--gray-500); cursor: pointer; font-family: inherit; }
    .lang-toggle button.on { background: var(--navy); color: #fff; }
    /* story sections */
    .story { padding: 90px 0; background: var(--white); }
    .story + .story { border-top: 1px solid var(--gray-100); }
    .story-inner { max-width: 760px; margin: 0 auto; text-align: center; }
    .story .kicker { font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: var(--primary); margin-bottom: 14px; }
    .story h2 { font-family: var(--font-display); font-size: clamp(26px, 3.6vw, 38px); color: var(--navy); line-height: 1.22; margin-bottom: 18px; }
    .story p.lead { font-size: 17px; line-height: 1.7; color: var(--gray-600); margin-bottom: 18px; }
    .dm-list { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin: 18px 0 8px; }
    .dm-list span { background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 999px; padding: 8px 16px; font-size: 14px; color: var(--navy); font-weight: 500; }
    .story .cta-row { margin-top: 26px; }
    /* pricing group */
    .price-group-label { text-align: center; margin: 48px 0 18px; }
    .price-group-label h3 { font-family: var(--font-display); font-size: 24px; color: var(--navy); }
    .price-group-label p { font-size: 14px; color: var(--gray-500); margin-top: 4px; }
    .price-group-label:first-child { margin-top: 0; }
  `;
