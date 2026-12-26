# Platform design guides: Google's Material 3 and Apple's Human Interface Guidelines

Checked 24 December 2026. All five web calls were searches, so I read the extracts they returned, not whole pages.

- **Cited Findings** = read during this task. **(3P)** = read only in a third party's copy.
- **Unchecked** = known from before, not confirmed.
- **App:** = what it means here. Counts were measured in `app.css`, version 2.13.1 (1 CSS px = 1dp).
- Dates marked ≈ come from the search tool's page age.

## 1. Type

### Takeaway
Material has 11 text sizes in all, 4 of them between 11 and 18. The app has 28, and 13 in that range.

### Cited Findings
- Material's scale, size/line height in sp (3P; * = unchecked) — [Material 3 handbook](https://gist.github.com/tsotnetunes/318281ddcc35f0c99afa8c6e3ea32f95), [Type reference](https://github.com/hamen/material-3-skill/blob/master/skills/material-3/references/typography-and-shape.md)

| | Large | Medium | Small |
|---|---|---|---|
| Display | 57/64 | 45/52 | 36/44 |
| Headline | 32/40 | 28/36 | 24/32 |
| Title | 22/28 | 16/24 | 14/20 |
| Body | 16/24 | 14/20 | 12/16 |
| Label | 14/20 | 12/16* | 11/16* |

  Weight is 500 for title medium, title small and labels, 400 elsewhere. Tracking: display large −0.25, title medium +0.15 ([second copy](https://github.com/yhongm/material-design-skill/blob/master/references/typography.md)), body large +0.5. App: move every size onto this table; 94 of 381 size rules use half pixels.
- Since ≈May 2025 each of the 15 styles has an "emphasized" twin for highlights — [Typography, Google](https://m3.material.io/styles/typography/overview). Size stays; weight 400 becomes 500, and 500 becomes 700 (3P) — [m3x pull request](https://github.com/will-white/bootstrap-material-library/pull/2). App: 7 weights, and 135 of 141 weight rules are 600 or more: overused bold.
- iOS defaults, size/leading in pt: Large Title 34/41, Title 1 28/34, Headline 17/22 semibold, Body 17/22 — [Typography, Apple, ≈Dec 2025](https://developer.apple.com/design/human-interface-guidelines/typography). App: its 15px base is small for Apple, normal for Google.
- The floor is 11pt — [UI Design Dos and Don'ts, Apple](https://developer.apple.com/design/tips/). App: `.wbadge small` is 10px.
- Two or three text styles cover most screens — [Size Classes and Core Components, Apple, 2017](https://developer.apple.com/videos/play/wwdc2017/812/?time=445). Old; no newer count turned up. App: test each screenshot against it.
- Section headings take title-style capitals (Like This) — [Adopting Liquid Glass, Apple, ≈Jul 2025](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass). App: 13 all-caps rules compete with 17px sentence-case headings. Pick one style.
- Readers should be able to double the text size — [Accessibility, Apple](https://developer.apple.com/design/human-interface-guidelines/foundations/accessibility/). App: `MainActivity.java` line 103 stops at 120%.

### Inferences
- Enough for this app: 28/36 screen title, 22/28 next-up card, 16/24 titles, 14/20 details, 12/16 captions.

### Gaps
- Unchecked: Apple's Title 2 22/28, Title 3 20/25, Callout 16/21, Subhead 15/20, Footnote 13/18, Captions 12/16 and 11/13; its advice against light weights (the 54px temperature is weight 300) and many typefaces.
- Unchecked tracking: title small +0.1, body medium +0.25, body small +0.4, label large +0.1, other labels +0.5.
- No Material rule on all-caps labels found.

## 2. Spacing and layout

### Takeaway
This is the least verified part: the grid and margin numbers are unchecked.

### Cited Findings
- Side padding on a small button went from 24dp to 16dp, ≈May 2025 — [Buttons, Google](https://m3.material.io/components/buttons/overview). App: `.btn` has 18px, `.btn.sm` 14px.
- Apple's standard widget margin is 16pt — [Widgets, Apple](https://developer.apple.com/design/human-interface-guidelines/components/system-experiences/widgets). App: its 16px page margin matches.
- In menus, Google rates an empty gap above a line for showing groups — [Menus, Google](https://m3.material.io/components/menus/guidelines). App: separate with space first.

### Inferences
- Space between groups should be about double the space inside. App: 22px above a heading and 10px below is right. The weak point: 15 gap values, with half of all uses off the 4px step. Use 4, 8, 12, 16 and 24.

### Gaps
- Unchecked (Material): 4dp steps on an 8dp grid, 16dp phone margins, 16dp card padding, at most 8dp between cards. App: event cards have 12px padding and sit 10px apart.

## 3. Cards and boxes

### Takeaway
Space and headings come before boxes, and a border is Material's loudest card style.

### Cited Findings
- A box must earn its place: Google prefers space, a heading or a line wherever that already makes the order clear — [Cards, Google](https://m3.material.io/components/cards/guidelines). App: most event-page boxes can become a heading plus space.
- Loudness rises from filled to elevated to outlined — same page. App: `.box` and `.ev` combine fill, shadow and border, so everything shouts. Keep the fill; save the border for one item.
- Full-width lines inside a card signal content that opens — same page. App: use them only on expandable rows.
- Surface tone is one of Google's tools for showing importance — [Start building with Material 3 Expressive, Google, ≈May 2025](https://m3.material.io/blog/building-with-m3-expressive). App: dark cards differ from the page by only 1.1–1.2:1, so borders do the work. Use two or three solid tones.
- Liquid Glass is for controls and navigation, not content — [Materials, Apple](https://developer.apple.com/design/human-interface-guidelines/materials). App: blur the tab bar and sky buttons, not cards.
- Brand color belongs in the scrolling page, not solid bars — [Communicate your brand identity on iOS, Apple, 2026](https://developer.apple.com/videos/play/wwdc2026/251/). App: the painted sky is in the right place.

### Gaps
- Unchecked: Apple says boxes inside boxes look busy, and suggests padding and alignment instead. Material has five surface tones, lowest to highest.

## 4. Corners

### Takeaway
There are ten steps, and nested corners follow a subtraction rule.

### Cited Findings
- Steps in dp: 0, 4, 8, 12, 16, 20, 28, 32, 48, full — [Shape, Google](https://m3.material.io/styles/shape/corner-radius-scale). 20, 32 and 48 arrived with Expressive (3P) — [material-3 skill](https://github.com/hamen/material-3-skill/blob/master/skills/material-3/SKILL.md). App: 31 radii, with 69 of 171 uses on a step. The 22px card should be 20.
- Inner corner = outer corner minus the padding between; a capsule's radius is half its height — [Get to know the new design system, Apple, 2025](https://developer.apple.com/videos/play/wwdc2025/356/). App: a 22px card with 12px padding needs 10px inside; the event badge has 15.

### Gaps
- Which component uses which step: cards 12 (3P, same skill). Unchecked: chips 8, floating button 16, dialogs and sheets 28, buttons full.

## 5. Color

### Takeaway
Three accents, and 4.5:1 contrast for small text.

### Cited Findings
- 26 roles: three accents, plus error, surface and outline. "Container" shades are fills, never words or icons — [Color roles, Google](https://m3.material.io/styles/color/roles). App: seven accents (gold, sky, rose, mint, yellow, red, lilac) before event-type colors.
- Small text needs 4.5:1, large 3:1; decoration is exempt — [Writing and text, Google](https://m3.material.io/foundations/writing). Apple: 4.5:1 up to 17pt, 3:1 from 18pt or in bold — [Accessibility, Apple](https://developer.apple.com/design/human-interface-guidelines/accessibility.md). Its goal for small text in custom colors is 7:1 — [Dark Mode, Apple, ≈Aug 2024](https://developer.apple.com/design/human-interface-guidelines/dark-mode). App: `--faint`, used at 11.5–13px, fails in the light look (3.6:1 on cards, 3.1:1 at the page bottom) and in the wallpaper look's fallback colors (4.4, 3.8). Dark passes mid-page (5.0).

### Gaps
- No official rule for good, warning and bad colors turned up. Unchecked: Material supplies only error; other statuses are custom colors, backed by an icon or word.
- Unchecked: primary marks main actions, secondary quieter controls, tertiary a contrasting accent.

## 6. Buttons and chips

### Takeaway
One strong button per screen, chips only for choosing, and 48dp to tap.

### Cited Findings
- Tap area: 48×48dp, about 9mm, even around a 24dp icon — [Designing, Google](https://m3.material.io/foundations/designing/structure). Apple: 44×44pt — [Buttons, Apple](https://developer.apple.com/design/human-interface-guidelines/buttons.md). App: round header buttons are 42px, chips and small buttons 38, segmented and small round buttons 36. I found only `.qbtn` enlarging its tap area.
- Of three strengths, the highest goes to the screen's one main action — [All buttons, Google](https://m3.material.io/components/all-buttons). App: allow one gold button per screen (not counted yet).
- Icon buttons rank filled, tonal, outlined, standard; filled stays rare — [Icon buttons, Google](https://m3.material.io/components/icon-buttons/guidelines). App: allow one in the header.
- Four chip types (assist, filter, input, suggestion) handle side choices such as narrowing a list; main choices are buttons — [Chips, Google](https://m3.material.io/components/chips/guidelines). App: none of these is a plain label, yet `.tag` can't be tapped and is chip-shaped. Use plain text with an icon.

### Gaps
- Unchecked: Apple allows one or two prominent buttons per view. Material chips are 32dp tall and come in sets.

## 7. Evidence for Material 3 Expressive

### Takeaway
A large study, run by Google on its own design.

### Cited Findings
- 46 studies, over 18,000 people; key controls stood out up to 4 times faster — [Start building with Material 3 Expressive, Google, ≈May 2025](https://m3.material.io/blog/building-with-m3-expressive). App: make the next-up card's one action unmistakable.
- In 10 apps, older people matched younger people's speed; usually they are slower. Liking peaked at 87%, among ages 18–24 — [Expressive Design: Google's UX Research, Google Design, ≈May 2025](https://design.google/library/expressive-material-design-google-research). App: clear emphasis helps every age in a family.

### Inferences
- "Up to" is a best case. The gain comes from one obvious control, which argues for fewer loud boxes, not more decoration.

### Gaps
- Google's warnings weren't in the extracts. Unchecked: it says expressive styling doesn't suit every context and familiar patterns should stay. Read the Google Design page before relying on that.
- I saw no sign of numbers changing in 2026, but didn't read the change logs.
