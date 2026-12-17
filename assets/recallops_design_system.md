# Design System: RecallOps
**Inspired by:** Better Stack Telemetry & AI SRE  
**Aesthetic:** Deep Obsidian-Navy Dark Mode, 1px Hairline Borders, Monospace Telemetry, Electric Indigo Accents

---

## 1. Brand Identity
* **Product Name:** **RecallOps**
* **Tagline:** *AI Incident Response That Never Makes the Same Mistake Twice.*
* **Visual Vibe:** Calm, high-density, mission-critical developer tool. No flashy neon gradients—uses deep midnight surfaces, crisp typography, and a single electric indigo accent so red `SEV-1` alerts and green `VERIFIED FIX` badges pop immediately.

---

## 2. Color Palette (Tailwind / CSS Variables)

### Surfaces & Backgrounds
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0E111B` | Main application background |
| `--bg-rail` | `#111420` | Far-left icon rail (`48px`) |
| `--bg-sidebar` | `#151926` | Secondary navigation sidebar (`210px`) |
| `--bg-card` | `#191D2C` | Standard cards, table containers, log panels |
| `--bg-elevated` | `#202538` | Hover states, dropdowns, active sidebar items |
| `--bg-code` | `#0B0D14` | Terminal blocks, CLI commands, Git diffs |

### Borders & Dividers
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--border-subtle` | `rgba(255, 255, 255, 0.07)` | Card outlines, table row dividers, sidebar edges |
| `--border-hover` | `rgba(255, 255, 255, 0.14)` | Interactive cards, inputs on hover |
| `--border-accent` | `rgba(99, 102, 241, 0.45)` | Active memory cards, focused inputs, glowing isometric outlines |

### Brand & Semantic Accents
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--accent-primary` | `#5E6AD2` | Primary CTA buttons (`Trigger Alert`, `Approve Patch`), active tabs |
| `--accent-hover` | `#6E7BF2` | Primary button hover state |
| `--accent-glow` | `rgba(94, 106, 210, 0.18)` | Subtle ambient glow behind active Hindsight Memory cards |
| `--status-success` | `#10B981` | `Active` service dot, `WORKED` outcome badge, Git diff additions (`+`) |
| `--status-danger` | `#EF4444` | `SEV-1` badge, `FAILED / DO NOT ROLLBACK` warning, Git diff removals (`-`) |
| `--status-warning` | `#F59E0B` | `Investigating` state, latency spikes, medium-confidence recall |
| `--status-memory` | `#818CF8` | Hindsight Memory citations (`INC-0412`), `Reflect` runbook updates |

### Typography Colors
* `--text-primary`: `#F3F4F6` (Headings, active nav items, primary values)
* `--text-secondary`: `#9CA3AF` (Descriptions, inactive nav items, table labels)
* `--text-muted`: `#64748B` (Timestamps, keyboard shortcuts `/`, metadata)

---

## 3. Typography
* **UI Sans-Serif:** `Inter` (Weights: `400`, `500`, `600`)
  * Page Title: `24px`, `font-semibold`, `-0.02em` tracking
  * Section Header: `14px`, `font-medium`, `#F3F4F6`
  * Body / Descriptions: `13px`, `leading-relaxed`, `#9CA3AF`
  * Micro Labels / Badges: `11px`, `font-medium`, uppercase tracking `0.04em`
* **Telemetry & Code Monospace:** `JetBrains Mono` (Weights: `400`, `500`)
  * Log Lines & Timestamps: `12px`, `tabular-nums` (ensures timestamps align vertically)
  * Git Diffs & CLI Commands: `12.5px`, `leading-6`

---

## 4. Layout & Grid Architecture (Better Stack Shell)

```
+------+-----------------+----------------------------------------------------+
| Rail | Sub-Sidebar     | Top Header Bar (Title | Search [/] | Primary CTA)  |
| 48px | 210px           +----------------------------------------------------+
|      |                 |                                                    |
| [⚡] | WAR ROOM        |  Main Workspace (12-column responsive grid)        |
| [📜] |  • #sev1-room   |  - Padding: 24px 32px                              |
| [🧠] |  • Live Tail    |  - Card Gap: 16px                                  |
| [📖] |                 |  - Max Content Width: 1440px                       |
| [📊] | MEMORY          |                                                    |
| [🔌] |  • Incidents    |                                                    |
|      |  • Runbooks     |                                                    |
|      |  • Learning     |                                                    |
+------+-----------------+----------------------------------------------------+
```

### Spacing & Radius Rules
* **Border Radius:**
  * Outer Cards & Modals: `10px` (`rounded-xl`)
  * Buttons, Inputs, Badges: `6px` (`rounded-md`)
  * Status Pills: `9999px` (`rounded-full`)
* **Density:** Compact and information-rich. Avoid oversized padding—use `16px` (`p-4`) inside standard cards and `8px 12px` inside dense log rows.