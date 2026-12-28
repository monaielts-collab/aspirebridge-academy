# AspireBridge Academy — Zero-Database Static Website

> *Bridge Your Potential. Achieve Your Goals.* — Multi-Exam Coaching: IELTS, CELPIP, TOEFL iBT, GATE & More.

A pure **HTML5, CSS3, and vanilla JavaScript** website with **zero Node.js build step** and **zero SQL database**. All dynamic content (tracks, mentors, testimonials, demo lectures, and launch offers) is stored in human-readable XML files under `/data/` and loaded via `fetch()` + `DOMParser`.

Designed for **free hosting on Cloudflare Pages** and future mobile app packaging (e.g., Capacitor/PWA).

---

## Folder Structure

```text
aspirebridge-academy/
├── index.html          # Homepage (offers, hero, tracks, fees, booking form, referrals, demos, reviews, FAQ, SEO cloud)
├── tutors.html         # Mentors & Mentor-Specific Testimonials with exam filters
├── demos.html          # Free Demo Lectures Library with lazy-loaded YouTube facades
├── about.html          # Academy profile, founder credentials, 6-step onboarding, policies, social links
├── portal.html         # Phase 2 Student Portal login placeholder & track-wise study tabs
├── css/
│   └── style.css       # Mobile-first stylesheet with brand CSS custom properties
├── js/
│   └── app.js          # XML loader, filters, dynamic tutor dropdown, referral generator, Web3Forms AJAX
├── data/
│   ├── tracks.xml      # Exam catalogue & fees (IELTS, CELPIP, TOEFL, GATE, Other)
│   ├── tutors.xml      # Mentor profiles & avatars
│   ├── testimonials.xml# Student reviews linked by tutor_id
│   ├── demos.xml       # Free demo lectures & YouTube IDs
│   └── offers.xml      # Announcement banner, promo codes, and referral perks
├── assets/             # Local editorial images (hero + mentor portraits)
├── _headers            # Cloudflare Pages security & XML cache-control headers
├── .gitignore          # Excludes OS, editor, log, and local env files
├── sitemap.xml         # SEO sitemap (update domain before launch)
├── robots.txt          # Crawler instructions (update domain before launch)
└── README.md
```

---

## 1. Local Preview

Because browsers block `fetch()` of local XML files over `file://`, preview with any static HTTP server:

```bash
cd aspirebridge-academy
python3 -m http.server 8080
# Open http://localhost:8080
```

---

## 2. How to Edit XML Content

All dynamic blocks refresh automatically when you save the XML files—no rebuild required:

- **`data/offers.xml`** — Update `<message>`, `<promo_code>` (`BRIDGE2027`), `<expiry>`, or referral credits. Set `active="false"` on `<announcement>` to hide the top bar.
- **`data/tracks.xml`** — Update batch names, durations, INR (`<fee_india>`), or USD (`<fee_intl>`) fees.
- **`data/tutors.xml`** — Add or update mentor profiles, `<exams>` (comma-separated categories), bios, and Instagram URLs.
- **`data/testimonials.xml`** — Link every `<testimonial>` to a mentor via `tutor_id="kavita-deshmukh"` (matching `id` in `tutors.xml`). Set `featured="true"` to surface it on the homepage.
- **`data/demos.xml`** — Replace each `DEMO_*` placeholder in `<youtube_id>` with your real 11-character YouTube video ID (for example, `dQw4w9WgXcQ`). While a `DEMO_*` placeholder is present, clicking the video facade displays a clean preview message instead of a broken iframe.

### Adding a New Exam Under "Other / More" (e.g., OET, Duolingo, GATE DA)

1. Open `data/tracks.xml` and copy any `<track>` block.
2. Give it a unique `id` (e.g., `id="duolingo"`).
3. Set `<code>` to the short label (e.g., `DET`) and `<category>` to `Other` (so it appears under the **More / Other** filter pill automatically and shows up inside the booking form dropdown).
4. Add or update a mentor in `data/tutors.xml` so `Other` appears in their `<exams>` list.
5. Save and redeploy!

---

## 3. Going Live — Keys & Contact Placeholders to Update

Replace the following placeholders before publishing to Cloudflare Pages:

1. **Web3Forms Access Key** (free form-to-email at https://web3forms.com/):
   - `js/app.js` — `CONFIG.web3formsKey` (`'YOUR_WEB3FORMS_ACCESS_KEY'`)
   - Hidden `<input name="access_key" value="YOUR_WEB3FORMS_ACCESS_KEY">` in:
     - `index.html` (both inline form and modal form)
     - `tutors.html`, `demos.html`, `about.html`, `portal.html` (modal forms)
2. **Academy Email**:
   - Search & replace `admissions@aspirebridgeacademy.example` across `js/app.js` and all 5 HTML files.
3. **WhatsApp Business Link & Phone Placeholder**:
   - Search & replace `https://wa.me/910000000000` and `+91 00000 00000 (Placeholder)` across `js/app.js` and all 5 HTML files.
4. **Social Media URLs**:
   - Search & replace `https://instagram.com/aspirebridgeacademy`, `https://youtube.com/@aspirebridgeacademy`, and `https://linkedin.com/company/aspirebridgeacademy` in all 5 HTML files and `data/tutors.xml`.
5. **Production Domain (SEO)**:
   - Search & replace `https://aspirebridgeacademy.example` in `sitemap.xml`, `robots.txt`, and `<link rel="canonical">` tags in all 5 HTML files.

---

## 4. Deploying to Cloudflare Pages (Free)

1. Push the contents of `aspirebridge-academy/` to a GitHub repository (or drag-and-drop the folder in Cloudflare Pages **Direct Upload**).
2. In Cloudflare Pages project settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave blank)*
   - **Build output directory:** `/`
3. Deploy — HTTPS, global CDN, and custom domains are included free.

---

## Compliance Note

Never modify copy to promise guaranteed IELTS bands, CELPIP CLB levels, TOEFL scores, or GATE ranks. AspireBridge Academy courses are structured preparation programmes whose outcomes depend on starting level, consistency, and target timelines.
