"use client";
import { useEffect, useState } from "react";
import { LANDING_STYLES } from "@/lib/landing-shared";

export default function LandingPage({ initialLang = "en" }: { initialLang?: "en" | "id" }) {
  const [lang, setLang] = useState<"en" | "id">(initialLang);

  // Apply language to the document root so CSS shows the right [data-lang] spans.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("rts_lang");
      if (saved === "en" || saved === "id") setLang(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-rtslang", lang);
    try { localStorage.setItem("rts_lang", lang); } catch {}
    document.querySelectorAll<HTMLElement>(".lang-en-btn").forEach((b) => b.classList.toggle("on", lang === "en"));
    document.querySelectorAll<HTMLElement>(".lang-id-btn").forEach((b) => b.classList.toggle("on", lang === "id"));
  }, [lang]);

  useEffect(() => {
    const nav = document.getElementById("nav");
    const handleScroll = () => {
      if (nav) nav.classList.toggle("scrolled", window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add("visible"); });
    }, { threshold: 0.1 });
    // Enable scroll animations only now that JS runs (content is visible by default otherwise)
    document.documentElement.classList.add("rts-anim");
    document.querySelectorAll(".fade-up").forEach(el => observer.observe(el));

    // Language toggle buttons (inside the dangerouslySetInnerHTML markup)
    const onLangClick = (e: Event) => {
      const t = (e.target as HTMLElement).closest("[data-setlang]");
      if (t) setLang(t.getAttribute("data-setlang") as "en" | "id");
    };
    document.addEventListener("click", onLangClick);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
      document.removeEventListener("click", onLangClick);
    };
  }, []);

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style dangerouslySetInnerHTML={{__html: LANDING_STYLES}} />
      <div dangerouslySetInnerHTML={{__html: BODY}} />
    </>
  );
}

// STYLES now imported from lib/landing-shared

const BODY = `

<!-- NAV -->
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

<!-- HERO -->
<section class="hero">
  <div class="container hero-content">
    <div class="badge badge-primary">🙏 <span class="rts-en">AI-powered outreach &amp; discipleship for ministries</span><span class="rts-id">Penjangkauan &amp; pemuridan bertenaga AI untuk pelayanan</span></div>
    <h1>
      <span class="rts-en">Turn your ministry's social media into a tool for <em>reaching</em> and <em>discipling</em> souls</span>
      <span class="rts-id">Ubah media sosial pelayanan Anda menjadi alat untuk <em>menjangkau</em> dan <em>memuridkan</em> jiwa</span>
    </h1>
    <p class="sub">
      <span class="rts-en">Your church creates spiritual content on Facebook, Instagram, and TikTok. The views grow, and the DMs start coming in — asking for prayer, wanting to share a burden, needing counseling. But messages often arrive when you and your team are busy, or still asleep. Don't let people who need help feel ignored because your reply came too late.</span>
      <span class="rts-id">Gereja Anda membuat konten rohani di Facebook, Instagram, dan TikTok. Viewsnya banyak, dan DM pun mulai berdatangan — minta didoakan, ingin curhat, butuh konseling. Tapi pesan sering masuk saat Anda dan tim sedang sibuk, atau masih tidur. Jangan biarkan orang yang butuh pertolongan merasa diabaikan karena balasan Anda terlambat.</span>
    </p>
    <div class="hero-buttons">
      <a href="/register" class="btn btn-primary" onclick="if(window.gtag)gtag('event','start_free_click',{location:'hero'})"><span class="rts-en">Start Free — No Credit Card →</span><span class="rts-id">Mulai Gratis — Tanpa Kartu Kredit →</span></a>
      <a href="#rts-chat" class="btn btn-outline"><span class="rts-en">See How It Works</span><span class="rts-id">Lihat Cara Kerjanya</span></a>
    </div>
    <div class="hero-stats">
      <div class="hero-stat"><div class="num">24/7</div><div class="label"><span class="rts-en">AI First Response</span><span class="rts-id">Balasan AI Pertama</span></div></div>
      <div class="hero-stat"><div class="num">&lt; 1 min</div><div class="label"><span class="rts-en">AI Response Time</span><span class="rts-id">Waktu Respons AI</span></div></div>
      <div class="hero-stat"><div class="num">WA</div><div class="label"><span class="rts-en">Escalation to You</span><span class="rts-id">Eskalasi ke Anda</span></div></div>
    </div>
  </div>
</section>

<!-- STORY: RTS CHAT -->
<section class="story" id="rts-chat">
  <div class="container"><div class="story-inner fade-up">
    <div class="kicker">RTS Chat</div>
    <h2><span class="rts-en">AI that answers first — and calls you when it matters</span><span class="rts-id">AI yang menjawab lebih dulu — dan memanggil Anda saat genting</span></h2>
    <p class="lead"><span class="rts-en">RTS Chat uses intelligent AI to answer at the start of every conversation, detect urgent situations, and escalate to your WhatsApp number — so you can step in directly when it truly matters.</span><span class="rts-id">RTS Chat menggunakan AI cerdas untuk menjawab di awal percakapan, mendeteksi situasi mendesak, dan melakukan eskalasi ke nomor WhatsApp Anda — sehingga Anda bisa langsung turun tangan saat benar-benar dibutuhkan.</span></p>
    <p class="lead"><span class="rts-en">Whether you serve alone or with a small team of 2–3, ReachTheSoul helps you care for every one of them.</span><span class="rts-id">Entah Anda melayani sendirian atau bersama tim kecil 2–3 orang, ReachTheSoul membantu Anda melayani mereka semua.</span></p>
    <div class="cta-row"><a href="/register" class="btn btn-primary" onclick="if(window.gtag)gtag('event','start_free_click',{location:'story_chat'})"><span class="rts-en">Start with RTS Chat — Free</span><span class="rts-id">Mulai dengan RTS Chat — Gratis</span></a></div>
  </div></div>
</section>

<!-- STORY: RTS CRM -->
<section class="story" id="rts-crm">
  <div class="container"><div class="story-inner fade-up">
    <div class="kicker">RTS CRM</div>
    <h2><span class="rts-en">From conversation to discipleship</span><span class="rts-id">Dari percakapan menjadi pemuridan</span></h2>
    <p class="lead"><span class="rts-en">RTS CRM supports documentation and the discipleship journey, so you know each person's history and can guide them to the right next step in their walk.</span><span class="rts-id">RTS CRM membantu dokumentasi dan perjalanan pemuridan, sehingga Anda tahu riwayat setiap responden dan dapat mengarahkan mereka ke langkah pemuridan yang tepat.</span></p>
    <p class="lead" style="font-weight:600;color:var(--navy)"><span class="rts-en">Don't let them be lost.</span><span class="rts-id">Jangan biarkan mereka terhilang.</span></p>
    <p class="lead" style="font-weight:700;color:var(--navy)"><span class="rts-en">They are precious and loved by Jesus Christ. Surely you love them too.</span><span class="rts-id">Mereka berharga dan dikasihi Yesus Kristus. Kamu tentunya juga mengasihi mereka.</span></p>
    <div class="cta-row"><a href="/register" class="btn btn-primary" onclick="if(window.gtag)gtag('event','start_free_click',{location:'story_crm'})"><span class="rts-en">Start today, at no cost</span><span class="rts-id">Mulai sekarang, tanpa biaya</span></a></div>
  </div></div>
</section>

<!-- DASHBOARD PREVIEW -->
<section class="dash" id="dashboard-preview">
  <div class="container">
    <div class="dash-header">
      <div class="badge">🖥 See It In Action</div>
      <h2>Take a look inside the dashboard</h2>
      <p>Everything your ministry needs to receive, respond to, and follow up on every prayer and conversation — in one clean, simple workspace. Click any screen to zoom in.</p>
    </div>
    <div class="dash-vp">
      <div class="dash-track" id="dashTrack">

        <div class="dash-slide">
          <div class="dash-browser">
            <div class="dash-bar"><span class="dash-tdot" style="background:#ff5f57"></span><span class="dash-tdot" style="background:#febc2e"></span><span class="dash-tdot" style="background:#28c840"></span><span class="dash-url">reachthesoul.org/dashboard/start</span></div>
            <div class="dash-imgwrap"><img src="/dashboard/1-start.png" alt="Guided setup"><span class="dash-zoom">🔍 Click to zoom</span></div>
          </div>
          <div class="dash-cap"><h3>Up and running in minutes</h3><p>A guided setup that checks itself off as each step starts working.</p></div>
        </div>

        <div class="dash-slide">
          <div class="dash-browser">
            <div class="dash-bar"><span class="dash-tdot" style="background:#ff5f57"></span><span class="dash-tdot" style="background:#febc2e"></span><span class="dash-tdot" style="background:#28c840"></span><span class="dash-url">reachthesoul.org/dashboard</span></div>
            <div class="dash-imgwrap"><img src="/dashboard/2-overview.png" alt="Overview dashboard"><span class="dash-zoom">🔍 Click to zoom</span></div>
          </div>
          <div class="dash-cap"><h3>Your whole ministry at a glance</h3><p>Open requests, people reached, and AI status — all in one summary.</p></div>
        </div>

        <div class="dash-slide">
          <div class="dash-browser">
            <div class="dash-bar"><span class="dash-tdot" style="background:#ff5f57"></span><span class="dash-tdot" style="background:#febc2e"></span><span class="dash-tdot" style="background:#28c840"></span><span class="dash-url">reachthesoul.org/dashboard/tickets</span></div>
            <div class="dash-imgwrap"><img src="/dashboard/3-tickets.png" alt="Unified inbox"><span class="dash-zoom">🔍 Click to zoom</span></div>
          </div>
          <div class="dash-cap"><h3>Every channel in one inbox</h3><p>WhatsApp, Instagram, Facebook and website chat become tracked conversations.</p></div>
        </div>

        <div class="dash-slide">
          <div class="dash-browser">
            <div class="dash-bar"><span class="dash-tdot" style="background:#ff5f57"></span><span class="dash-tdot" style="background:#febc2e"></span><span class="dash-tdot" style="background:#28c840"></span><span class="dash-url">reachthesoul.org/dashboard/respondents</span></div>
            <div class="dash-imgwrap"><img src="/dashboard/4-respondent.png" alt="Respondent journey"><span class="dash-zoom">🔍 Click to zoom</span></div>
          </div>
          <div class="dash-cap"><h3>Every person’s full journey</h3><p>Conversation history, ministry progress and counseling notes in one profile.</p></div>
        </div>

        <div class="dash-slide">
          <div class="dash-browser">
            <div class="dash-bar"><span class="dash-tdot" style="background:#ff5f57"></span><span class="dash-tdot" style="background:#febc2e"></span><span class="dash-tdot" style="background:#28c840"></span><span class="dash-url">reachthesoul.org/dashboard/admin/ai-settings</span></div>
            <div class="dash-imgwrap"><img src="/dashboard/5-ai.png" alt="AI settings"><span class="dash-zoom">🔍 Click to zoom</span></div>
          </div>
          <div class="dash-cap"><h3>AI that answers 24/7 — on your terms</h3><p>Auto-reply, escalation and crisis detection, with your own rules and prompt.</p></div>
        </div>

      </div>
      <div class="dash-ctrls">
        <button class="dash-btn" id="dashPrev" aria-label="Previous">‹</button>
        <div class="dash-dots" id="dashDots"></div>
        <button class="dash-btn" id="dashNext" aria-label="Next">›</button>
      </div>
    </div>
  </div>
  <div class="dash-lb" id="dashLb"><button class="dash-lb-x" id="dashLbX" aria-label="Close">×</button><img id="dashLbImg" src="" alt="Zoomed view"></div>
</section>

<!-- CTA -->
<section class="cta">
  <div class="container">
    <h2>Someone is reaching out<br />right now.</h2>
    <p>Will they find an empty inbox — or a ministry that cares? Start responding to every soul today.</p>
    <a href="/register" class="btn btn-primary" style="font-size:17px;padding:16px 36px;" onclick="if(window.gtag)gtag('event','start_free_click',{location:'bottom_cta'})">Start Free — Takes 2 Minutes →</a>
  </div>
</section>

<!-- CONTACT -->
<section class="contact" id="contact">
  <div class="container">
    <div class="contact-inner">
      <div class="contact-text">
        <h2>Have questions? Let's talk.</h2>
        <p>Not sure if ReachTheSoul is right for your church? Want a live demo? Need help with setup? Our team is here to help — no pressure, no sales pitch. Just a conversation about how we can serve your ministry.</p>
        <div class="contact-channels">
          <a href="https://wa.me/6285217971464?text=Hi%2C%20I%27m%20interested%20in%20ReachTheSoul%20for%20my%20church.%20Can%20you%20tell%20me%20more%3F" target="_blank" class="contact-card">
            <div class="contact-icon" style="background:#25D366;">
              <svg viewBox="0 0 24 24" fill="white" width="22" height="22"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            </div>
            <div>
              <strong>Chat on WhatsApp</strong>
              <span>Quick response, usually within minutes</span>
            </div>
            <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
          <a href="mailto:hello@reachthesoul.org?subject=Question%20about%20ReachTheSoul" class="contact-card">
            <div class="contact-icon" style="background:var(--navy-lighter);">
              <svg viewBox="0 0 24 24" fill="white" width="20" height="20"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6" fill="none" stroke="white" stroke-width="2"/></svg>
            </div>
            <div>
              <strong>Email Us</strong>
              <span>hello@reachthesoul.org</span>
            </div>
            <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
        </div>
      </div>
      <div class="contact-faq">
        <h3>Common questions</h3>
        <details>
          <summary>Is my congregation's data safe and private?</summary>
          <p>Absolutely. All data is encrypted, stored securely, and isolated per organization. No other church or ministry can access your data. We take confidentiality as seriously as you do.</p>
        </details>
        <details>
          <summary>Can the AI be trained on our specific theology?</summary>
          <p>Yes! You can customize the AI's system prompt to align with your church's doctrine, values, and pastoral approach. The AI will respond in accordance with your beliefs — whether Reformed, Charismatic, Catholic, Evangelical, or any tradition.</p>
        </details>
        <details>
          <summary>Does the AI replace human counselors?</summary>
          <p>Never. The AI serves as a first responder — providing immediate care and empathy so no message goes unanswered. For prayer, deeper counseling, or urgent situations, it seamlessly escalates to your human team. The human touch remains at the heart of every ministry interaction.</p>
        </details>
        <details>
          <summary>What channels does it support?</summary>
          <p>WhatsApp, Instagram DM, Facebook Messenger, website chat, and voice calls (via your own telephony provider). All messages flow into one unified inbox for your counseling team.</p>
        </details>
        <details>
          <summary>Can we try it before committing?</summary>
          <p>Yes! The Free plan is free forever — no credit card required. Start with website chat, explore the platform, and upgrade whenever you're ready.</p>
        </details>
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
</footer>

<script>
// Nav scroll effect
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 50);
});

// ── Dashboard slider ──
function rtsSlider(trackId, dotsId, prevId, nextId){
  var track = document.getElementById(trackId); if(!track) return;
  var dotsWrap = document.getElementById(dotsId);
  var slides = track.children;
  dotsWrap.innerHTML = '';
  for (var i=0;i<slides.length;i++){
    (function(i){
      var d = document.createElement('button');
      d.className = dotsId.indexOf('dash')===0 ? 'dash-dot' : 'tsm-dot';
      if(i===0) d.className += ' on';
      d.addEventListener('click', function(){ go(i); });
      dotsWrap.appendChild(d);
    })(i);
  }
  function go(i){ var s=slides[i]; if(s) track.scrollTo({left:s.offsetLeft-track.offsetLeft, behavior:'smooth'}); }
  function cur(){ var c=track.scrollLeft+track.clientWidth/2, best=0, bd=Infinity;
    for(var i=0;i<slides.length;i++){ var s=slides[i]; var cc=s.offsetLeft-track.offsetLeft+s.clientWidth/2; var dd=Math.abs(cc-c); if(dd<bd){bd=dd;best=i;} } return best; }
  function sync(){ var k=cur(); var ds=dotsWrap.children; for(var i=0;i<ds.length;i++){ ds[i].classList.toggle('on', i===k); } }
  track.addEventListener('scroll', function(){ requestAnimationFrame(sync); });
  var p=document.getElementById(prevId), n=document.getElementById(nextId);
  if(p) p.addEventListener('click', function(){ go(Math.max(0, cur()-1)); });
  if(n) n.addEventListener('click', function(){ go(Math.min(slides.length-1, cur()+1)); });
}
rtsSlider('dashTrack','dashDots','dashPrev','dashNext');

// ── Dashboard lightbox (zoom) ──
(function(){
  var lb=document.getElementById('dashLb'), lbImg=document.getElementById('dashLbImg');
  if(!lb) return;
  var wraps=document.querySelectorAll('#dashTrack .dash-imgwrap');
  wraps.forEach(function(w){ var img=w.querySelector('img'); w.addEventListener('click', function(){ lbImg.src=img.src; lb.classList.add('show'); }); });
  function close(){ lb.classList.remove('show'); lbImg.src=''; }
  lb.addEventListener('click', close);
  var x=document.getElementById('dashLbX'); if(x) x.addEventListener('click', close);
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') close(); });
})();

// Scroll reveal
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));
</script>

`;