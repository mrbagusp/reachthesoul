"use client";
import { useEffect, useState } from "react";
import { LANDING_STYLES } from "@/lib/landing-shared";

export default function PricingClient({ initialLang = "en" }: { initialLang?: "en" | "id" }) {
  const [lang, setLang] = useState<"en" | "id">(initialLang);

  useEffect(() => {
    try { const s = localStorage.getItem("rts_lang"); if (s === "en" || s === "id") setLang(s); } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-rtslang", lang);
    try { localStorage.setItem("rts_lang", lang); } catch {}
    document.querySelectorAll<HTMLElement>(".lang-en-btn").forEach((b) => b.classList.toggle("on", lang === "en"));
    document.querySelectorAll<HTMLElement>(".lang-id-btn").forEach((b) => b.classList.toggle("on", lang === "id"));
  }, [lang]);

  useEffect(() => {
    const nav = document.getElementById("nav");
    if (nav) nav.classList.add("scrolled");
    const onLangClick = (e: Event) => {
      const t = (e.target as HTMLElement).closest("[data-setlang]");
      if (t) setLang(t.getAttribute("data-setlang") as "en" | "id");
    };
    document.addEventListener("click", onLangClick);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(ent => { if (ent.isIntersecting) ent.target.classList.add("visible"); });
    }, { threshold: 0.1 });
    document.documentElement.classList.add("rts-anim");
    document.querySelectorAll(".fade-up").forEach(el => observer.observe(el));
    return () => { document.removeEventListener("click", onLangClick); observer.disconnect(); };
  }, []);

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style dangerouslySetInnerHTML={{__html: LANDING_STYLES}} />
      <div dangerouslySetInnerHTML={{__html: BODY}} />
    </>
  );
}

const BODY = `<!-- NAV -->
<nav id="nav">
  <div class="container nav-inner">
    <a href="#" class="nav-logo">
      <div class="nav-logo-icon"><span>RTS</span></div>
      <span class="nav-logo-text">ReachTheSoul</span>
    </a>
    <div class="nav-links">
      <a href="#rts-chat"><span class="rts-en">RTS Chat</span><span class="rts-id">RTS Chat</span></a>
      <a href="#rts-crm"><span class="rts-en">RTS CRM</span><span class="rts-id">RTS CRM</span></a>
      <a href="/pricing"><span class="rts-en">Pricing</span><span class="rts-id">Harga</span></a>
      <a href="/blog"><span class="rts-en">Resources</span><span class="rts-id">Sumber</span></a>
      <a href="#contact"><span class="rts-en">Contact</span><span class="rts-id">Kontak</span></a>
    </div>
    <div class="nav-cta">
      <span class="lang-toggle">
        <button data-setlang="en" class="lang-en-btn">EN</button>
        <button data-setlang="id" class="lang-id-btn">ID</button>
      </span>
      <a href="/login" class="btn btn-outline"><span class="rts-en">Sign In</span><span class="rts-id">Masuk</span></a>
      <a href="/register" class="btn btn-primary" onclick="if(window.gtag)gtag('event','start_free_click',{location:'hero'})"><span class="rts-en">Start Free</span><span class="rts-id">Mulai Gratis</span></a>
    </div>
  </div>
</nav>

<div style="height:90px"></div>

<!-- PRICING -->
<section class="pricing" id="pricing">
  <div class="container">
    <div class="pricing-header">
      <h2><span class="rts-en">Simple, transparent pricing</span><span class="rts-id">Harga sederhana &amp; transparan</span></h2>
      <p><span class="rts-en">Start free. Upgrade when you're ready. No contracts, cancel anytime.</span><span class="rts-id">Mulai gratis. Upgrade saat Anda siap. Tanpa kontrak, berhenti kapan saja.</span></p>
    </div>

    <!-- GROUP 1: RTS CHAT -->
    <div class="price-group-label">
      <h3>RTS Chat</h3>
      <p><span class="rts-en">To answer &amp; reach out</span><span class="rts-id">Untuk menjawab &amp; menjangkau</span></p>
    </div>
    <div class="pricing-grid">
      <div class="price-card">
        <h3>Free</h3>
        <div class="amount">$0</div>
        <div class="desc"><span class="rts-en">Try it out. Website chat only.</span><span class="rts-id">Coba dulu. Chat website saja.</span></div>
        <ul>
          <li><span class="rts-en">1 user</span><span class="rts-id">1 pengguna</span></li>
          <li><span class="rts-en">50 respondents</span><span class="rts-id">50 responden</span></li>
          <li><span class="rts-en">Website chat widget</span><span class="rts-id">Widget chat website</span></li>
          <li><span class="rts-en">Basic reporting</span><span class="rts-id">Laporan dasar</span></li>
        </ul>
        <a href="/register" class="btn btn-dark" onclick="if(window.gtag)gtag('event','start_free_click',{location:'pricing_free'})"><span class="rts-en">Get Started Free</span><span class="rts-id">Mulai Gratis</span></a>
      </div>
      <div class="price-card">
        <h3>RTSChat Pro</h3>
        <div class="amount">$7<span>/mo</span></div>
        <div class="desc"><span class="rts-en">AI + keyword replies across social.</span><span class="rts-id">AI + balasan keyword di media sosial.</span></div>
        <ul>
          <li><span class="rts-en">1 user</span><span class="rts-id">1 pengguna</span></li>
          <li><span class="rts-en">300 active respondents/mo</span><span class="rts-id">300 responden aktif/bln</span></li>
          <li><span class="rts-en">Unlimited keyword auto-reply</span><span class="rts-id">Balasan keyword tanpa batas</span></li>
          <li><span class="rts-en">AI first response + crisis escalation</span><span class="rts-id">Balasan AI + eskalasi darurat</span></li>
          <li><span class="rts-en">Instagram &amp; Facebook DM</span><span class="rts-id">DM Instagram &amp; Facebook</span></li>
        </ul>
        <a href="/register" class="btn btn-dark" onclick="if(window.gtag)gtag('event','start_free_click',{location:'pricing_rtschat_pro'})"><span class="rts-en">Start with Pro</span><span class="rts-id">Mulai Pro</span></a>
      </div>
      <div class="price-card popular">
        <h3>RTSChat Ministry</h3>
        <div class="amount">$12<span>/mo</span></div>
        <div class="desc"><span class="rts-en">More volume for growing ministries.</span><span class="rts-id">Volume lebih besar untuk pelayanan bertumbuh.</span></div>
        <ul>
          <li><span class="rts-en">1 user</span><span class="rts-id">1 pengguna</span></li>
          <li><span class="rts-en">1,000 active respondents/mo</span><span class="rts-id">1.000 responden aktif/bln</span></li>
          <li><span class="rts-en">Unlimited keyword auto-reply</span><span class="rts-id">Balasan keyword tanpa batas</span></li>
          <li><span class="rts-en">AI first response + crisis escalation</span><span class="rts-id">Balasan AI + eskalasi darurat</span></li>
          <li><span class="rts-en">WhatsApp add-on available</span><span class="rts-id">Add-on WhatsApp tersedia</span></li>
        </ul>
        <a href="/register" class="btn btn-primary" onclick="if(window.gtag)gtag('event','start_free_click',{location:'pricing_rtschat_ministry'})"><span class="rts-en">Start with Ministry</span><span class="rts-id">Mulai Ministry</span></a>
      </div>
    </div>

    <!-- GROUP 2: RTS CRM -->
    <div class="price-group-label">
      <h3>RTS CRM</h3>
      <p><span class="rts-en">To document &amp; disciple</span><span class="rts-id">Untuk dokumentasi &amp; pemuridan</span></p>
    </div>
    <div class="pricing-grid">
      <div class="price-card">
        <h3>RTS CRM Starter</h3>
        <div class="amount">$49<span>/mo</span></div>
        <div class="desc"><span class="rts-en">Full pastoral CRM. For most churches.</span><span class="rts-id">CRM pastoral penuh. Untuk kebanyakan gereja.</span></div>
        <ul>
          <li><span class="rts-en">3 users</span><span class="rts-id">3 pengguna</span></li>
          <li><span class="rts-en">500 respondents</span><span class="rts-id">500 responden</span></li>
          <li><span class="rts-en">Everything in RTS Chat</span><span class="rts-id">Semua fitur RTS Chat</span></li>
          <li><span class="rts-en">Respondent profiles &amp; tickets</span><span class="rts-id">Profil responden &amp; tiket</span></li>
          <li><span class="rts-en">Journey &amp; outcome tracking</span><span class="rts-id">Pelacakan perjalanan &amp; hasil</span></li>
          <li><span class="rts-en">Team management &amp; CSV export</span><span class="rts-id">Manajemen tim &amp; ekspor CSV</span></li>
          <li class="feat-fee"><span class="rts-en">WhatsApp fees billed directly by Meta*</span><span class="rts-id">Biaya WhatsApp ditagih langsung oleh Meta*</span></li>
        </ul>
        <a href="/register" class="btn btn-dark" onclick="if(window.gtag)gtag('event','start_free_click',{location:'pricing_starter'})"><span class="rts-en">Start with Starter</span><span class="rts-id">Mulai Starter</span></a>
      </div>
      <div class="price-card popular">
        <h3>RTS CRM Growth</h3>
        <div class="amount">$149<span>/mo</span></div>
        <div class="desc"><span class="rts-en">Omnichannel + advanced AI.</span><span class="rts-id">Omnichannel + AI canggih.</span></div>
        <ul>
          <li><span class="rts-en">15 users</span><span class="rts-id">15 pengguna</span></li>
          <li><span class="rts-en">2,000 respondents</span><span class="rts-id">2.000 responden</span></li>
          <li><span class="rts-en">Instagram &amp; Facebook DM <em style="color:var(--gray-400);font-style:normal;">· TikTok soon</em></span><span class="rts-id">DM Instagram &amp; Facebook <em style="color:var(--gray-400);font-style:normal;">· TikTok segera</em></span></li>
          <li><span class="rts-en">24/7 AI counselor (advanced)</span><span class="rts-id">Konselor AI 24/7 (canggih)</span></li>
          <li class="feat-escalation"><span class="rts-en">AI crisis detection &amp; WhatsApp escalation</span><span class="rts-id">Deteksi krisis AI &amp; eskalasi WhatsApp</span></li>
          <li><span class="rts-en">Advanced analytics &amp; priority support</span><span class="rts-id">Analitik lanjutan &amp; dukungan prioritas</span></li>
        </ul>
        <a href="/register" class="btn btn-primary" onclick="if(window.gtag)gtag('event','start_free_click',{location:'pricing_growth'})"><span class="rts-en">Start with Growth</span><span class="rts-id">Mulai Growth</span></a>
      </div>
      <div class="price-card">
        <h3>RTS CRM Enterprise</h3>
        <div class="amount"><span style="font-size:14px;color:var(--gray-400);font-weight:400;"><span class="rts-en">starting at </span><span class="rts-id">mulai </span></span>$499<span>/mo</span></div>
        <div class="desc"><span class="rts-en">For large organizations.</span><span class="rts-id">Untuk organisasi besar.</span></div>
        <ul>
          <li><span class="rts-en">Unlimited users &amp; respondents</span><span class="rts-id">Pengguna &amp; responden tanpa batas</span></li>
          <li><span class="rts-en">All channels + API access</span><span class="rts-id">Semua channel + akses API</span></li>
          <li><span class="rts-en">AI trained on your doctrine</span><span class="rts-id">AI dilatih sesuai doktrin Anda</span></li>
          <li><span class="rts-en">Dedicated account manager</span><span class="rts-id">Manajer akun khusus</span></li>
          <li><span class="rts-en">SLA guarantee &amp; priority onboarding</span><span class="rts-id">Jaminan SLA &amp; onboarding prioritas</span></li>
        </ul>
        <a href="/register" class="btn btn-dark" onclick="if(window.gtag)gtag('event','start_free_click',{location:'pricing_enterprise'})"><span class="rts-en">Start with Enterprise</span><span class="rts-id">Mulai Enterprise</span></a>
        <p style="margin-top:8px;font-size:12px;color:#888;"><span class="rts-en">Need custom setup? <a href="mailto:hello@reachthesoul.org" style="color:#2DD4BF;">Contact us</a></span><span class="rts-id">Butuh setup khusus? <a href="mailto:hello@reachthesoul.org" style="color:#2DD4BF;">Hubungi kami</a></span></p>
      </div>
    </div>

    <p class="wa-fee-note">* <strong>WhatsApp message fees:</strong> Since Oct 1, 2026, Meta charges per WhatsApp message sent. These fees are billed by Meta directly to your WhatsApp Business account &mdash; ReachTheSoul adds no markup. Rates vary by country (<a href="https://business.whatsapp.com/products/platform-pricing" target="_blank" rel="noopener">see Meta's rates</a>). Track your estimated cost live in your dashboard.</p>

    <div class="ministry-note">
      <p>If cost is the only thing standing between your ministry and reaching more souls, don't let it stop you. Talk to us &mdash; we'll find a way together.</p>
      <div class="ministry-note-contacts">
        <a href="https://wa.me/6285217971464?text=Hi%2C%20our%20ministry%20is%20interested%20in%20ReachTheSoul%20but%20we%20have%20a%20budget%20constraint.%20Can%20we%20talk%3F" target="_blank" class="ministry-contact">
          <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          <span>+62 852-1797-1464</span>
        </a>
        <a href="mailto:hello@reachthesoul.org" class="ministry-contact">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
          <span>hello@reachthesoul.org</span>
        </a>
      </div>
    </div>
  </div>
</section>


<!-- FOOTER -->
<footer>
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <div class="logo">
          <div class="logo-icon"><span>RTS</span></div>
          <span class="logo-text">ReachTheSoul</span>
        </div>
        <p>Helping churches and ministries respond 24/7 in a minute — without losing the human touch.</p>
      </div>
      <div class="footer-links">
        <div>
          <h4>Product</h4>
          <a href="/#rts-chat">RTS Chat</a>
          <a href="/#rts-crm">RTS CRM</a>
          <a href="/pricing">Pricing</a>
          <a href="/login">Sign In</a>
          <a href="/register" onclick="if(window.gtag)gtag('event','start_free_click',{location:'footer'})">Sign Up Free</a>
        </div>
        <div>
          <h4>Solutions</h4>
          <a href="/prayer-crm">Prayer Request Software</a>
          <a href="/pastoral-care-platform">Pastoral Care Software</a>
          <a href="/church-counseling-software">Church Counseling Software</a>
          <a href="/church-whatsapp-management">WhatsApp for Churches</a>
          <a href="/church-crisis-response">Pastoral Escalation Alerts</a>
        </div>
        <div>
          <h4>Learn</h4>
          <a href="/blog">Blog &amp; Resources</a>
          <a href="/blog/why-every-church-needs-a-crm">Why Every Church Needs a CRM</a>
          <a href="/blog/best-pastoral-care-software">Best Pastoral Care Software</a>
          <a href="/blog/best-crm-for-churches-and-ministries">Best Church CRM Software</a>
          <a href="/blog/what-happens-when-church-has-no-follow-up-system">Church Follow-Up System</a>
          <a href="/blog/whatsapp-crm-for-church-outreach">WhatsApp for Church Outreach</a>
        </div>
        <div>
          <h4>Company</h4>
  <a href="mailto:hello@reachthesoul.org">Contact Us</a>
  <a href="mailto:hello@reachthesoul.org">Partner With Us</a>
  <a href="/privacy">Privacy Policy</a>
  <a href="/terms">Terms of Service</a>
  <a href="/data-deletion">Data Deletion</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
  <p>&copy; 2026 ReachTheSoul. Where every soul finds care.</p>
  <p style="margin-top: 8px; font-size: 11px; color: var(--gray-500); opacity: 0.7;">Powered by Blessing Media Global</p>
</div>
  </div>
</footer>`;
