/* ==========================================================================
   AspireBridge Academy — Zero-Database XML Engine & Interactivity
   Pure vanilla JavaScript (ES6+). No build step, no frameworks, no SQL.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     CONFIGURATION — Update these values before publishing to Cloudflare Pages
     ------------------------------------------------------------------------ */
  const CONFIG = {
    // Paste your Web3Forms Access Key from https://web3forms.com/
    // (Also update the hidden <input name="access_key"> values in HTML if changed)
    web3formsKey: 'c43008d9-5569-4ab0-9718-6c045ab28b60',
    web3formsEndpoint: 'https://api.web3forms.com/submit',
    academyEmail: 'admissions@aspirebridgeacademy.example',
    whatsappUrl: 'https://wa.me/910000000000?text=Hello%20AspireBridge%20Academy%2C%20I%20would%20like%20to%20book%20a%20Free%2020-Min%20Assessment.'
  };

  /* Cache parsed XML datasets to avoid duplicate fetches */
  const xmlCache = {};
  const state = {
    tracks: [],
    tutors: [],
    testimonials: [],
    demos: [],
    offers: null
  };

  /* ------------------------------------------------------------------------
     HELPERS
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    const raw = String(url ?? '').trim();
    if (/^(https?:\/\/|mailto:|tel:|\/|\.\/|#|\?)/i.test(raw)) return raw;
    if (/^[a-z0-9_\-/]+\.[a-z0-9]+/i.test(raw)) return raw;
    return '#';
  }

  function getTagText(parent, tagName, fallback = '') {
    const el = parent ? parent.querySelector(tagName) : null;
    return el ? el.textContent.trim() : fallback;
  }

  function normalizeCategory(value) {
    const v = String(value ?? '').trim().toLowerCase();
    if (v === 'more' || v === 'pte' || v === 'gre') return 'other';
    return v;
  }

  async function loadXML(path) {
    if (xmlCache[path]) return xmlCache[path];
    const response = await fetch(path, {
      cache: 'no-store',
      headers: { Accept: 'application/xml, text/xml' }
    });
    if (!response.ok) {
      throw new Error(`Could not load ${path} (HTTP ${response.status})`);
    }
    const text = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'application/xml');
    const parseErr = doc.querySelector('parsererror');
    if (parseErr) {
      throw new Error(`Invalid XML syntax in ${path}`);
    }
    xmlCache[path] = doc;
    return doc;
  }

  async function loadAllData() {
    const results = await Promise.allSettled([
      loadXML('data/tracks.xml'),
      loadXML('data/tutors.xml'),
      loadXML('data/testimonials.xml'),
      loadXML('data/demos.xml'),
      loadXML('data/offers.xml')
    ]);

    if (results[0].status === 'fulfilled') {
      state.tracks = Array.from(results[0].value.querySelectorAll('track')).map((node) => ({
        id: node.getAttribute('id') || '',
        featured: node.getAttribute('featured') === 'true',
        code: getTagText(node, 'code'),
        name: getTagText(node, 'name'),
        category: getTagText(node, 'category'),
        badge: getTagText(node, 'badge'),
        summary: getTagText(node, 'summary'),
        duration: getTagText(node, 'duration'),
        format: getTagText(node, 'format'),
        feeIndia: getTagText(node, 'fee_india'),
        feeIntl: getTagText(node, 'fee_intl'),
        highlights: getTagText(node, 'highlights'),
        ctaLabel: getTagText(node, 'cta_label', 'Book Free Assessment')
      }));
    }

    if (results[1].status === 'fulfilled') {
      state.tutors = Array.from(results[1].value.querySelectorAll('tutor')).map((node) => {
        const examsRaw = getTagText(node, 'exams');
        return {
          id: node.getAttribute('id') || '',
          founder: node.getAttribute('founder') === 'true',
          name: getTagText(node, 'name'),
          role: getTagText(node, 'role'),
          examsRaw,
          exams: examsRaw.split(',').map((e) => e.trim()).filter(Boolean),
          qualification: getTagText(node, 'qualification'),
          experience: getTagText(node, 'experience'),
          bio: getTagText(node, 'bio'),
          specialties: getTagText(node, 'specialties'),
          avatar: getTagText(node, 'avatar'),
          instagram: getTagText(node, 'instagram')
        };
      });
    }

    if (results[2].status === 'fulfilled') {
      state.testimonials = Array.from(results[2].value.querySelectorAll('testimonial')).map((node) => ({
        id: node.getAttribute('id') || '',
        tutorId: node.getAttribute('tutor_id') || '',
        featured: node.getAttribute('featured') === 'true',
        studentName: getTagText(node, 'student_name'),
        location: getTagText(node, 'location'),
        exam: getTagText(node, 'exam'),
        scoreBefore: getTagText(node, 'score_before'),
        scoreAfter: getTagText(node, 'score_after'),
        date: getTagText(node, 'date'),
        quote: getTagText(node, 'quote')
      }));
    }

    if (results[3].status === 'fulfilled') {
      state.demos = Array.from(results[3].value.querySelectorAll('demo')).map((node) => ({
        id: node.getAttribute('id') || '',
        tutorId: node.getAttribute('tutor_id') || '',
        featured: node.getAttribute('featured') === 'true',
        exam: getTagText(node, 'exam'),
        topic: getTagText(node, 'topic'),
        title: getTagText(node, 'title'),
        duration: getTagText(node, 'duration'),
        youtubeId: getTagText(node, 'youtube_id'),
        description: getTagText(node, 'description'),
        thumbnail: getTagText(node, 'thumbnail', 'assets/hero_academy.jpg')
      }));
    }

    if (results[4].status === 'fulfilled') {
      const doc = results[4].value;
      const ann = doc.querySelector('announcement');
      const ref = doc.querySelector('referral');
      state.offers = {
        announcement: ann
          ? {
              active: ann.getAttribute('active') !== 'false',
              label: getTagText(ann, 'label', 'Update'),
              message: getTagText(ann, 'message'),
              promoCode: getTagText(ann, 'promo_code'),
              promoSummary: getTagText(ann, 'promo_summary'),
              ctaText: getTagText(ann, 'cta_text', 'Book Free Assessment')
            }
          : null,
        referral: ref
          ? {
              prefix: getTagText(ref, 'code_prefix', 'REFER'),
              defaultCode: getTagText(ref, 'default_code', 'BRIDGE500'),
              headline: getTagText(ref, 'headline'),
              description: getTagText(ref, 'description'),
              studentBenefit: getTagText(ref, 'student_benefit'),
              friendBenefit: getTagText(ref, 'friend_benefit'),
              terms: getTagText(ref, 'terms')
            }
          : null,
        promos: Array.from(doc.querySelectorAll('promos > promo')).map((p) => ({
          id: p.getAttribute('id') || '',
          code: getTagText(p, 'code'),
          title: getTagText(p, 'title'),
          discountIndia: getTagText(p, 'discount_india'),
          discountIntl: getTagText(p, 'discount_intl'),
          expiry: getTagText(p, 'expiry'),
          note: getTagText(p, 'note')
        }))
      };
    }

    return results.some((r) => r.status === 'rejected');
  }

  function getTutorById(id) {
    return state.tutors.find((t) => t.id === id) || null;
  }

  /* ------------------------------------------------------------------------
     TOAST & CLIPBOARD
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(message) {
    let toast = document.getElementById('ab-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ab-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(successMsg || `Copied: ${text}`);
      return true;
    } catch {
      showToast(`Please copy manually: ${text}`);
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     SHARED NAVIGATION
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.site-nav');
    if (!toggle || !nav) return;

    function closeNav() {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    nav.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) closeNav();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav();
        toggle.focus();
      }
    });

    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !e.target.closest('.site-header')) {
        closeNav();
      }
    });
  }

  /* ------------------------------------------------------------------------
     ANNOUNCEMENT BAR (from offers.xml)
     ------------------------------------------------------------------------ */
  function renderAnnouncementBar() {
    const bar = document.getElementById('announcement-bar');
    if (!bar || !state.offers || !state.offers.announcement) return;
    const ann = state.offers.announcement;
    if (!ann.active) {
      bar.hidden = true;
      return;
    }
    bar.innerHTML = `
      <div class="container announcement-bar__inner">
        <span class="announcement-bar__label">${escapeHtml(ann.label)}</span>
        <span class="announcement-bar__text">${escapeHtml(ann.message)}</span>
        ${ann.promoCode ? `
          <button type="button" class="promo-copy-btn" data-copy="${escapeHtml(ann.promoCode)}" title="Copy promo code">
            <span>Code: ${escapeHtml(ann.promoCode)}</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
        ` : ''}
        <a href="index.html#book-assessment" class="announcement-bar__cta" data-open-booking="assessment">${escapeHtml(ann.ctaText)}</a>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TRACKS RENDERER (Homepage overview + Modular Pricing Cards)
     ------------------------------------------------------------------------ */
  function renderTracks(filter = 'all') {
    const grid = document.getElementById('tracks-grid');
    if (!grid) return;

    const key = normalizeCategory(filter);
    const items = key === 'all'
      ? state.tracks
      : state.tracks.filter((t) => normalizeCategory(t.category) === key);

    if (!items.length) {
      grid.innerHTML = `<div class="state-message">No exam tracks matched this filter yet. Check <code>data/tracks.xml</code> to add new exams.</div>`;
      return;
    }

    grid.innerHTML = items.map((t) => `
      <article class="card track-card" data-category="${escapeHtml(t.category)}">
        <div class="track-card__top">
          <span class="exam-tag">${escapeHtml(t.code)}</span>
          <span class="track-card__badge">${escapeHtml(t.badge)}</span>
        </div>
        <h3>${escapeHtml(t.name)}</h3>
        <p class="track-card__summary">${escapeHtml(t.summary)}</p>
        <div class="track-card__meta">
          <div class="meta-row"><span>Duration</span><strong>${escapeHtml(t.duration)}</strong></div>
          <div class="meta-row"><span>India Fee</span><strong>${escapeHtml(t.feeIndia)}</strong></div>
          <div class="meta-row"><span>Intl Fee</span><strong>${escapeHtml(t.feeIntl)}</strong></div>
        </div>
        <div class="track-card__actions">
          <button type="button" class="btn btn--navy btn--sm" data-open-booking="assessment" data-exam="${escapeHtml(t.category)}">Book Free Assessment</button>
          <a href="tutors.html?exam=${encodeURIComponent(t.category)}" class="btn btn--outline btn--sm">${escapeHtml(t.ctaLabel)}</a>
        </div>
      </article>
    `).join('');
  }

  function renderPricingCards() {
    const container = document.getElementById('modular-pricing-grid');
    if (!container) return;

    const others = state.tracks.filter((t) => t.id !== 'ielts');
    container.innerHTML = others.map((t) => `
      <article class="card">
        <div class="track-card__top">
          <span class="exam-tag exam-tag--teal">${escapeHtml(t.code)}</span>
          <span class="track-card__badge">${escapeHtml(t.duration)}</span>
        </div>
        <h3>${escapeHtml(t.name)}</h3>
        <p class="track-card__summary">${escapeHtml(t.highlights)}</p>
        <div class="track-card__meta">
          <div class="meta-row"><span>India</span><strong>${escapeHtml(t.feeIndia)}</strong></div>
          <div class="meta-row"><span>International</span><strong>${escapeHtml(t.feeIntl)}</strong></div>
        </div>
        <div class="track-card__actions">
          <button type="button" class="btn btn--gold btn--sm" data-open-booking="enrollment" data-exam="${escapeHtml(t.category)}">Enrol in ${escapeHtml(t.code)}</button>
          <a href="demos.html?exam=${encodeURIComponent(t.category)}" class="btn btn--outline btn--sm">Watch Demo</a>
        </div>
      </article>
    `).join('');
  }

  /* ------------------------------------------------------------------------
     DEMO LECTURES (Lazy-loaded YouTube Facades)
     ------------------------------------------------------------------------ */
  function buildDemoCard(demo) {
    const tutor = getTutorById(demo.tutorId);
    const tutorName = tutor ? tutor.name : 'AspireBridge Mentor';
    const isPlaceholder = !demo.youtubeId || /^DEMO_|^REPLACE_/i.test(demo.youtubeId);

    return `
      <article class="card demo-card" data-category="${escapeHtml(demo.exam)}">
        <div class="yt-slot" data-demo-id="${escapeHtml(demo.id)}" data-yt-id="${escapeHtml(demo.youtubeId)}" data-title="${escapeHtml(demo.title)}">
          <button type="button" class="yt-facade" aria-label="Play demo lecture: ${escapeHtml(demo.title)}">
            <img src="${escapeHtml(sanitizeUrl(demo.thumbnail))}" alt="${escapeHtml(demo.title)}" loading="lazy" width="640" height="360">
            <span class="yt-facade__scrim">
              <span class="yt-facade__top">
                <span class="exam-tag">${escapeHtml(demo.exam)}</span>
                <span class="yt-facade__dur">${escapeHtml(demo.duration)}</span>
              </span>
            </span>
            <span class="yt-play" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            </span>
          </button>
        </div>
        <div class="demo-card__body">
          <div class="demo-card__meta">
            <span>${escapeHtml(demo.topic)}</span>
            <span>${isPlaceholder ? 'Sample Slot' : 'HD Lecture'}</span>
          </div>
          <h3>${escapeHtml(demo.title)}</h3>
          <p class="demo-card__desc">${escapeHtml(demo.description)}</p>
          <div class="demo-card__foot">
            <span>Mentor: <strong>${escapeHtml(tutorName)}</strong></span>
            <button type="button" class="inline-link" style="background:none;border:0;padding:0;cursor:pointer;font-size:0.84rem;" data-open-booking="assessment" data-exam="${escapeHtml(demo.exam)}" data-tutor="${escapeHtml(demo.tutorId)}">Book with Mentor</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderDemos(containerId, filter = 'all', featuredOnly = false) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const key = normalizeCategory(filter);
    let items = state.demos.slice();
    if (featuredOnly) items = items.filter((d) => d.featured);
    if (key !== 'all') items = items.filter((d) => normalizeCategory(d.exam) === key);

    if (!items.length) {
      container.innerHTML = `<div class="state-message">No demo lectures found for this exam filter yet. More sessions are uploaded weekly.</div>`;
      return;
    }

    container.innerHTML = items.map(buildDemoCard).join('');
  }

  function handleFacadeClick(btn) {
    const slot = btn.closest('.yt-slot');
    if (!slot) return;
    const ytId = slot.getAttribute('data-yt-id') || '';
    const title = slot.getAttribute('data-title') || 'Demo Lecture';

    // Real 11-character YouTube ID loads youtube-nocookie iframe lazily
    if (/^[a-zA-Z0-9_-]{11}$/.test(ytId)) {
      slot.innerHTML = `
        <div class="yt-iframe-wrap">
          <iframe
            src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0"
            title="${escapeHtml(title)}"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen></iframe>
        </div>
      `;
      return;
    }

    // Graceful preview card when placeholder DEMO_* ID is still active
    slot.innerHTML = `
      <div class="yt-iframe-wrap">
        <div class="yt-sample-panel">
          <strong>Sample Demo Video Slot</strong>
          <p>This lecture facade is ready for your YouTube link. Replace <code>${escapeHtml(ytId || 'DEMO_ID')}</code> in <code>data/demos.xml</code> with an 11-character YouTube video ID to stream it directly here.</p>
          <a href="index.html#book-assessment" class="btn btn--gold btn--sm" data-open-booking="assessment">Book Live 20-Min Demo Instead</a>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TESTIMONIALS (Homepage Featured)
     ------------------------------------------------------------------------ */
  function renderFeaturedTestimonials() {
    const container = document.getElementById('featured-testimonials-grid');
    if (!container) return;

    const items = state.testimonials.filter((r) => r.featured).slice(0, 4);
    if (!items.length) {
      container.innerHTML = `<div class="state-message">Learner feedback will appear here once loaded from <code>data/testimonials.xml</code>.</div>`;
      return;
    }

    container.innerHTML = items.map((r) => {
      const tutor = getTutorById(r.tutorId);
      return `
        <article class="card review-card">
          <div class="track-card__top">
            <span class="exam-tag exam-tag--teal">${escapeHtml(r.exam)}</span>
            <span class="review-card__score">${escapeHtml(r.scoreBefore)} &rarr; ${escapeHtml(r.scoreAfter)}</span>
          </div>
          <p class="review-card__quote">&ldquo;${escapeHtml(r.quote)}&rdquo;</p>
          <div class="review-card__footer">
            <div class="review-card__author">
              <strong>${escapeHtml(r.studentName)}</strong>
              <span>${escapeHtml(r.location)} · ${escapeHtml(r.date)}</span>
            </div>
            ${tutor ? `<a href="tutors.html?exam=${encodeURIComponent(r.exam)}#${encodeURIComponent(tutor.id)}" class="inline-link" style="font-size:0.8rem;">${escapeHtml(tutor.name.split(' ')[0])}</a>` : ''}
          </div>
        </article>
      `;
    }).join('');
  }

  /* ------------------------------------------------------------------------
     TUTORS & LINKED TESTIMONIALS PAGE (tutors.html)
     ------------------------------------------------------------------------ */
  function renderTutorsPage(filter = 'all') {
    const container = document.getElementById('tutors-grid');
    if (!container) return;

    const key = normalizeCategory(filter);
    const items = key === 'all'
      ? state.tutors
      : state.tutors.filter((t) => t.exams.some((ex) => normalizeCategory(ex) === key));

    if (!items.length) {
      container.innerHTML = `<div class="state-message">No mentors listed for this track yet. Please reach out for custom 1:1 matching.</div>`;
      return;
    }

    container.innerHTML = items.map((t) => {
      const reviews = state.testimonials.filter((r) => r.tutorId === t.id);
      const firstExam = t.exams[0] || 'IELTS';
      const firstName = t.name.replace(/^Dr\.\s*/i, '').split(' ')[0];
      return `
        <article class="card tutor-card" id="${escapeHtml(t.id)}">
          <div class="tutor-card__head">
            <img src="${escapeHtml(sanitizeUrl(t.avatar))}" alt="${escapeHtml(t.name)}, ${escapeHtml(t.role)}" class="tutor-avatar" loading="lazy" width="82" height="82">
            <div>
              <h3>${escapeHtml(t.name)}</h3>
              <p class="tutor-card__role">${escapeHtml(t.role)}</p>
              <div class="tutor-badges">
                ${t.exams.map((ex) => `<span class="exam-tag exam-tag--gold">${escapeHtml(ex)}</span>`).join('')}
              </div>
            </div>
          </div>

          <div class="tutor-details">
            <div><strong>Credentials:</strong> ${escapeHtml(t.qualification)}</div>
            <div><strong>Experience:</strong> ${escapeHtml(t.experience)}</div>
            <div><strong>Focus Areas:</strong> ${escapeHtml(t.specialties)}</div>
          </div>

          <p class="tutor-bio">${escapeHtml(t.bio)}</p>

          <div class="tutor-card__actions">
            <button type="button" class="btn btn--gold btn--sm" data-open-booking="assessment" data-exam="${escapeHtml(firstExam)}" data-tutor="${escapeHtml(t.id)}">
              Book Assessment with ${escapeHtml(firstName)}
            </button>
            <a href="${escapeHtml(sanitizeUrl(t.instagram))}" target="_blank" rel="noopener noreferrer" class="btn btn--outline btn--sm">
              Instagram Profile
            </a>
          </div>

          ${reviews.length ? `
            <div class="tutor-reviews">
              <h4 class="tutor-reviews__title">Student Experiences (${reviews.length})</h4>
              ${reviews.map((r) => `
                <blockquote class="mini-review" style="margin-inline:0;">
                  <p>&ldquo;${escapeHtml(r.quote)}&rdquo;</p>
                  <footer class="mini-review__meta">
                    <span>${escapeHtml(r.studentName)} · ${escapeHtml(r.exam)}</span>
                    <span>${escapeHtml(r.scoreBefore)} &rarr; ${escapeHtml(r.scoreAfter)}</span>
                  </footer>
                </blockquote>
              `).join('')}
            </div>
          ` : ''}
        </article>
      `;
    }).join('');
  }

  /* ------------------------------------------------------------------------
     REFERRAL WIDGET
     ------------------------------------------------------------------------ */
  function initReferralWidget() {
    const widget = document.getElementById('referral-widget');
    if (!widget || !state.offers || !state.offers.referral) return;

    const ref = state.offers.referral;
    const headline = widget.querySelector('[data-ref-headline]');
    const desc = widget.querySelector('[data-ref-desc]');
    const studentPerk = widget.querySelector('[data-ref-student]');
    const friendPerk = widget.querySelector('[data-ref-friend]');
    const terms = widget.querySelector('[data-ref-terms]');
    const nameInput = widget.querySelector('#ref-name-input');
    const urlOutput = widget.querySelector('#ref-url-output');
    const copyBtn = widget.querySelector('#ref-copy-btn');

    if (headline) headline.textContent = ref.headline;
    if (desc) desc.textContent = ref.description;
    if (studentPerk) studentPerk.textContent = ref.studentBenefit;
    if (friendPerk) friendPerk.textContent = ref.friendBenefit;
    if (terms) terms.textContent = ref.terms;

    const baseUrl = `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, '')}index.html`;

    function buildLink() {
      const cleaned = (nameInput ? nameInput.value : '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 14);
      const code = cleaned || ref.defaultCode || 'BRIDGE500';
      const link = `${baseUrl}?ref=${encodeURIComponent(code)}#book-assessment`;
      if (urlOutput) urlOutput.value = link;
      return { code, link };
    }

    buildLink();
    if (nameInput) nameInput.addEventListener('input', buildLink);
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const { link, code } = buildLink();
        copyText(link, `Referral link (${code}) copied!`);
      });
    }
  }

  /* ------------------------------------------------------------------------
     FILTER PILL GROUPS
     ------------------------------------------------------------------------ */
  function initFilterGroup(groupSelector, onFilter) {
    const group = document.querySelector(groupSelector);
    if (!group) return;
    const buttons = Array.from(group.querySelectorAll('[data-filter]'));

    function activate(value) {
      const target = normalizeCategory(value);
      buttons.forEach((btn) => {
        const active = normalizeCategory(btn.getAttribute('data-filter')) === target;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      onFilter(value);
    }

    group.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      activate(btn.getAttribute('data-filter') || 'all');
    });

    const params = new URLSearchParams(window.location.search);
    const examParam = params.get('exam');
    if (examParam && buttons.some((b) => normalizeCategory(b.getAttribute('data-filter')) === normalizeCategory(examParam))) {
      activate(examParam);
    } else {
      activate('all');
    }
  }

  /* ------------------------------------------------------------------------
     BOOKING & ENROLLMENT FORMS (Dynamic Exam + Tutor Dropdown Filtering)
     ------------------------------------------------------------------------ */
  function populateExamSelect(selectEl) {
    if (!selectEl) return;
    const current = selectEl.value;
    const options = state.tracks.map((t) =>
      `<option value="${escapeHtml(t.category)}" data-track-name="${escapeHtml(t.name)}">${escapeHtml(t.name)}</option>`
    ).join('');
    selectEl.innerHTML = `<option value="">Select target exam…</option>${options}<option value="Other">Other / Custom Exam Enquiry</option>`;
    if (current) selectEl.value = current;
  }

  function populateTutorSelect(selectEl, examCategory, preferredTutorId = '') {
    if (!selectEl) return;
    const norm = normalizeCategory(examCategory);
    const matches = !norm || norm === 'all'
      ? state.tutors
      : state.tutors.filter((t) => t.exams.some((ex) => normalizeCategory(ex) === norm));

    const list = matches.length ? matches : state.tutors;
    selectEl.innerHTML = `<option value="any">Any Available Specialist Mentor</option>` +
      list.map((t) =>
        `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} (${escapeHtml(t.exams.join(', '))})</option>`
      ).join('');

    if (preferredTutorId && list.some((t) => t.id === preferredTutorId)) {
      selectEl.value = preferredTutorId;
    }
  }

  function setFormMode(form, mode) {
    const isEnroll = mode === 'enrollment';
    const modeInput = form.querySelector('input[name="submission_type"]');
    const subjectInput = form.querySelector('input[name="subject"]');
    const submitBtn = form.querySelector('[data-submit-btn]');
    const toggleButtons = form.querySelectorAll('[data-form-mode]');

    toggleButtons.forEach((btn) => {
      const active = btn.getAttribute('data-form-mode') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (modeInput) modeInput.value = isEnroll ? 'Full Course Enrollment' : 'Free 20-Min Assessment / Registration';
    if (subjectInput) subjectInput.value = isEnroll
      ? 'New Course Enrollment - AspireBridge Academy (IELTS, CELPIP, TOEFL, GATE)'
      : 'New Demo Booking - AspireBridge Academy (IELTS, CELPIP, TOEFL, GATE)';
    if (submitBtn) {
      submitBtn.textContent = isEnroll ? 'Submit Course Enrollment Request' : 'Book My Free 20-Min Assessment';
    }
  }

  function wireBookingForm(form) {
    if (!form) return;

    const examSelect = form.querySelector('[data-exam-select]');
    const tutorSelect = form.querySelector('[data-tutor-select]');
    const refInput = form.querySelector('input[name="referral_code"]');
    const statusBox = form.querySelector('.form-status');
    const accessKeyInput = form.querySelector('input[name="access_key"]');

    if (accessKeyInput && CONFIG.web3formsKey !== 'YOUR_WEB3FORMS_ACCESS_KEY') {
      accessKeyInput.value = CONFIG.web3formsKey;
    }

    populateExamSelect(examSelect);
    populateTutorSelect(tutorSelect, examSelect ? examSelect.value : '');

    if (examSelect && tutorSelect) {
      examSelect.addEventListener('change', () => {
        populateTutorSelect(tutorSelect, examSelect.value);
      });
    }

    form.querySelectorAll('[data-form-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setFormMode(form, btn.getAttribute('data-form-mode') || 'assessment');
      });
    });

    // Auto-fill from URL parameters (?ref=CODE&exam=IELTS&tutor=kavita-deshmukh)
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref');
    const examParam = params.get('exam');
    const tutorParam = params.get('tutor');
    if (refInput && refParam) {
      refInput.value = refParam.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
    }
    if (examSelect && examParam) {
      const match = state.tracks.find((t) => normalizeCategory(t.category) === normalizeCategory(examParam));
      if (match) {
        examSelect.value = match.category;
        populateTutorSelect(tutorSelect, match.category, tutorParam || '');
      }
    } else if (tutorSelect && tutorParam) {
      populateTutorSelect(tutorSelect, '', tutorParam);
    }

    setFormMode(form, 'assessment');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const honeypot = form.querySelector('input[name="botcheck"]');
      if (honeypot && honeypot.checked) return;

      const submitBtn = form.querySelector('[data-submit-btn]');
      const originalText = submitBtn ? submitBtn.textContent : 'Submit';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending request…';
      }

      const data = Object.fromEntries(new FormData(form).entries());
      const tutorObj = getTutorById(data.preferred_mentor);
      if (tutorObj) data.preferred_mentor = tutorObj.name;

      const currentKey = String(data.access_key || '').trim();
      const usingPlaceholderKey = !currentKey || currentKey === 'YOUR_WEB3FORMS_ACCESS_KEY';

      if (statusBox) {
        statusBox.className = 'form-status is-visible';
      }

      if (usingPlaceholderKey) {
        // Clean demo/setup confirmation when Web3Forms key has not yet been pasted
        setTimeout(() => {
          if (statusBox) {
            statusBox.className = 'form-status form-status--info is-visible';
            statusBox.innerHTML = `
              <strong>Form validated (preview mode).</strong> Thank you, ${escapeHtml(data.full_name || 'Learner')}!
              Your ${escapeHtml(data.submission_type || 'request')} for <strong>${escapeHtml(data.target_exam || 'your exam')}</strong> is ready.
              To deliver live submissions to your inbox, paste your Web3Forms Access Key in <code>js/app.js</code> (line 15) and the hidden <code>access_key</code> field.
            `;
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
          }
          showToast('Form validated! Paste your Web3Forms key for live email delivery.');
        }, 350);
        return;
      }

      let didSucceed = false;
      try {
        const res = await fetch(CONFIG.web3formsEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await res.json();

        if (res.ok && result.success) {
          didSucceed = true;
          if (statusBox) {
            statusBox.className = 'form-status form-status--success is-visible';
            statusBox.innerHTML = `
              <strong>Thank you! Your request has been received.</strong> Hi ${escapeHtml(data.full_name)},
              our academic team will confirm your <strong>${escapeHtml(data.submission_type)}</strong> for <strong>${escapeHtml(data.target_exam)}</strong> within 1 business day via email or WhatsApp.
            `;
          }
          form.reset();
          populateTutorSelect(tutorSelect, '');
          setFormMode(form, 'assessment');
          showToast('Submission received — we will be in touch shortly!');
        } else {
          throw new Error(result.message || 'Submission could not be completed.');
        }
      } catch (err) {
        if (statusBox) {
          statusBox.className = 'form-status form-status--error is-visible';
          statusBox.innerHTML = `
            <strong>Could not send right now.</strong> ${escapeHtml(err.message)} Please try again or reach us directly via WhatsApp.
          `;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (!didSucceed) submitBtn.textContent = originalText;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     GLOBAL BOOKING MODAL
     ------------------------------------------------------------------------ */
  function initBookingModal() {
    const modal = document.getElementById('booking-modal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.modal__close');
    const backdrop = modal.querySelector('.modal__backdrop');
    const form = modal.querySelector('form');
    let lastTrigger = null;

    function openModal({ mode = 'assessment', exam = '', tutor = '' } = {}) {
      lastTrigger = document.activeElement;
      if (form) {
        setFormMode(form, mode);
        const examSelect = form.querySelector('[data-exam-select]');
        const tutorSelect = form.querySelector('[data-tutor-select]');
        if (examSelect && exam) {
          const match = state.tracks.find((t) => normalizeCategory(t.category) === normalizeCategory(exam));
          if (match) {
            examSelect.value = match.category;
            populateTutorSelect(tutorSelect, match.category, tutor);
          } else {
            populateTutorSelect(tutorSelect, '', tutor);
          }
        } else if (tutorSelect && tutor) {
          populateTutorSelect(tutorSelect, '', tutor);
        }
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const firstField = modal.querySelector('input[name="full_name"]');
      if (firstField) setTimeout(() => firstField.focus(), 60);
    }

    function closeModal() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
    }

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-open-booking]');
      if (!trigger) return;
      // On homepage, allow anchor jump to inline booking if explicitly requested via data-scroll-booking
      if (trigger.hasAttribute('data-scroll-booking') && document.getElementById('book-assessment')) {
        return;
      }
      e.preventDefault();
      openModal({
        mode: trigger.getAttribute('data-open-booking') || 'assessment',
        exam: trigger.getAttribute('data-exam') || '',
        tutor: trigger.getAttribute('data-tutor') || ''
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     PORTAL TABS & PLACEHOLDER LOGIN
     ------------------------------------------------------------------------ */
  function initPortalPage() {
    const tabButtons = Array.from(document.querySelectorAll('[data-portal-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-portal-panel]'));
    if (tabButtons.length) {
      tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-portal-tab');
          tabButtons.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-selected', String(active));
          });
          panels.forEach((p) => {
            const active = p.getAttribute('data-portal-panel') === target;
            p.classList.toggle('is-active', active);
            p.hidden = !active;
          });
        });
      });
    }

    const loginForm = document.getElementById('portal-login-form');
    if (loginForm) {
      const status = loginForm.querySelector('.form-status');
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!loginForm.checkValidity()) {
          loginForm.reportValidity();
          return;
        }
        if (status) {
          status.className = 'form-status form-status--info is-visible';
          status.innerHTML = '<strong>Phase 2 Preview:</strong> Dedicated student accounts and live homework uploads open with the 11 January 2027 cohort. Meanwhile, explore the sample study guides in the tabs on the right or contact your mentor on WhatsApp.';
        }
        showToast('Student Portal logins launch in Phase 2.');
      });
    }
  }

  /* ------------------------------------------------------------------------
     GLOBAL DELEGATED ACTIONS (Copy buttons, YouTube facades)
     ------------------------------------------------------------------------ */
  function initDelegatedEvents() {
    document.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        const value = copyBtn.getAttribute('data-copy');
        if (value) copyText(value, `Promo code ${value} copied!`);
        return;
      }

      const facade = e.target.closest('.yt-facade');
      if (facade) {
        handleFacadeClick(facade);
      }
    });
  }

  /* ------------------------------------------------------------------------
     BOOTSTRAP
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', async () => {
    initNavigation();
    initDelegatedEvents();
    initPortalPage();

    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    const hadError = await loadAllData();
    if (hadError && window.location.protocol === 'file:') {
      showToast('Serve via a local HTTP server (not file://) so XML data loads cleanly.');
    }

    renderAnnouncementBar();

    // Homepage blocks
    if (document.getElementById('tracks-grid')) {
      initFilterGroup('#home-track-filters', (cat) => renderTracks(cat));
    }
    renderPricingCards();
    renderDemos('featured-demos-grid', 'all', true);
    renderFeaturedTestimonials();
    initReferralWidget();

    // Inner pages
    if (document.getElementById('tutors-grid')) {
      initFilterGroup('#tutor-exam-filters', (cat) => renderTutorsPage(cat));
    }
    if (document.getElementById('demos-library-grid')) {
      initFilterGroup('#demo-exam-filters', (cat) => renderDemos('demos-library-grid', cat, false));
    }

    // Wire all booking forms (inline + modal)
    document.querySelectorAll('form[data-booking-form]').forEach(wireBookingForm);
    initBookingModal();

    // Scroll to hash if linked from another page (e.g., tutors.html#kavita-deshmukh)
    if (window.location.hash) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 120);
    }
  });
})();
