# 🔒 Privacy

> **Plain-language summary: we keep almost nothing, and nothing that identifies you.**
> This describes the hackathon prototype (December 2026). A full data protection impact assessment under the Personal Data Protection Act 2026 is planned before any public launch.

---

## 📋 What happens to your data

| Data | Stored? | Where | How long |
|---|---|---|---|
| What you type to Bondhu | ❌ | Tab memory only | Gone when you close the tab |
| Phone numbers, emails, links in your message | ❌ | Scrubbed before any classifier sees the text | — |
| Your plan, tracker notes, pasted links, edited templates | ❌ | Tab memory only | Gone when you close the tab |
| Evidence files and fingerprints | ❌ Never uploaded | Your device (memory + Web Worker) | Until you close the tab |
| Files you export (ZIP, CSV, TXT) | ✅ | **Your own device only** | You decide — neutral names like `notes.csv` |
| Language choice (বাংলা / English) | ✅ | `localStorage` on your device | Until you clear it |
| Help path for this tab | ✅ | `sessionStorage` | This tab; cleared by **Quick exit** |
| Anything on our servers | ❌ | — | — |

> If a remote classifier is configured (`NEXT_PUBLIC_CLASSIFIER_URL`), only the **already-scrubbed** text is sent to it, and it is not stored.

---

## 🌐 What the site never does

- ❌ Accounts, logins or social sign-in
- ❌ Trackers, analytics pixels or ads
- ❌ Fetching previews or icons for links you paste
- ❌ Selling or sharing data, or training models on what you type
- ❌ Contacting anyone on your behalf

---

## 🧭 Your choices

- Use **Quick exit** (button or `Esc`) at any time.
- Close the tab to clear everything held in memory.
- Clear site data in your browser to remove the language choice.

---

## 👥 Team contact details

The `/about` page lists team members' contact details, published with each person's consent. Questions about privacy: **prottoysahadip2@gmail.com**
