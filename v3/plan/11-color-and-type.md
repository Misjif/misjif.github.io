# Color and type: what each color means, how to underline, and when to use bold (3.9)

On 28 December 2026 the owner read the color audit (every text color and underline in the app, measured in Dark, Light and Phone colors and compared with 31 sources) and said: *"go ahead and make the color changes and underline changes as advised by the experts, make sure you understand their advice entirely beforehand. Also consider bold and italicized and other forms of formatting and what experts advise when it comes those types of things for information display in a UI on a phone app."*

This page is the result: each rule in a line, where it comes from, and what it means in this app. [`../DESIGN.md`](../DESIGN.md) has the short version, to keep. The sources are numbered as in the audit (S1 to S31, listed at the end with their quotes), and the new ones for type start at S32.

## What stays as it was

The audit found the basics right, and they stay:

- **Color is never the only clue.** Every colored phrase is also a sentence that says it ("You can make it," "Book today"), and it's bold, so it differs in two ways. WCAG asks for exactly this: *"provide a redundant visual cue for users who may not be able to discern a difference in text color"* (S43; S1).
- **The painting gives the page its color.** Neutral words carry the page; four meaning colors and one gold button. *"The neutral gray family is dominant"* (S23); *"Reserve the accent color for what you want to stand out the most"* (S12).
- **Pale meaning colors on dark, deep ones on light,** because *"More saturated colors tend to visually 'vibrate' against darker backgrounds"* (S10).

## Color: one job each

| # | Rule | Source | In this app |
|---|---|---|---|
| C1 | One color, one meaning, everywhere. *"Avoid using the same color to mean different things."* | Apple, Color (S7); NN/g (S12); Android (S8) | Each meaning color has one job, below. The same words are never coral in one place and plain in another. |
| C2 | Coral has three related jobs: **act now or by a deadline; this won't work; something broke or will be lost** (every second tap of something that can't be undone). *"Avoid using status indicators when no user action is required."* | Carbon, Status indicators (S22); Butterick: *"if everything is emphasized, then nothing is emphasized"* (S28) | Plain facts go bold ink: "Closed Mondays" in a place's hours, "Anna said no" on an event. Book ahead says coral **Today** once, on the first row with its dot; the rows under it say Today in ink. A row's name is never coral. "Tap again to sign out" turns coral like every other second tap. "Stop sharing" is coral only on its second tap. A required field that's still empty keeps its coral words: it needs you now. |
| C3 | Mint is good news only: it works, it fits, it's done, it's on. | NN/g (S12); Atlassian: *"Don't use an accent when the color has semantic meaning"* (S25) | New on a setting, a search match, a list's times, a leave time, "Come by 9:45", "You gave it 8 of 10", "You've got this one", "Comparing" and "Free" in Decide's table go neutral (prices are neutral everywhere). "You're going", "You can make it", "Everything's packed", "Linked", "It's on", a yes, and a better day stay mint. |
| C4 | Color only on the rows that differ, and one colored lead in a sentence. *"As a rule of thumb max 10% of your content should be highlighted."* | NN/g 60-30-10 (S12); Baymard (S36) | Find's rows, the map's cards, Kind, Saved for later and Our week's open days: the time is ink, and only a row that doesn't work gets coral. On Plans, "Leave at 4 PM." is bold ink when "It isn't booked yet." follows in coral. |
| C5 | Faded words are a step lighter, never see-through. Text that's still there to be read needs 4.5:1, with no rounding. | WCAG 1.4.3 (S4); Material keeps its faintest step for disabled text (S10) | Past stops, a plan called off, paused notifications: ink becomes soft, soft becomes mute, a meaning color becomes soft. Icons and the line may still fade. Past days in a month (inactive) stay faint, as WCAG allows. |
| C6 | Her shift's tan apart from coral by lightness. *"Use any 2 colors as long as they vary by lightness."* | Smashing (S27); Tableau (S26) | Dark: `#DDA577` → `#C19469`. Light: `#94530F` → `#562B02` (see "Not followed" for why not the audit's `#703F0E`). The widget's hill and its picture in Settings get the same Dark tan. Her work is tan wherever it's said, Our week's lines too, except on a date chip (a fill), where it stays soft. |
| C7 | Light's meaning colors a step deeper, for the sun. *"In bright surroundings, colors look darker and more muted."* | Apple (S7); WCAG 1.4.6 (S5) | Mint `#006742`, coral `#A83000`, violet `#5C47BE`: at least 5.3 to 1 on every page. Meaning colors never sit on a fill in Light. Where the phone asks for more contrast (`prefers-contrast: more`), soft words come almost to ink and small print to soft. |
| C8 | One coral for every "needs you" dot, one rule for each thing. | Android: *"if you establish a pattern, repeat it throughout the app"* (S8) | The dot on Settings' round button is `--need`, as the tab's is. `--kick` (never used) is gone, and `mark` has one rule. The bedtime mark under the hill is violet, as Bedtime on the line is. |
| C9 | A state needs 3:1. | WCAG 1.4.11 (S6) | The star that's on, in Light: `#C98A00` (2.6:1 on its button) → `#A06C00` (4.3). |
| C10 | Focus shows on any background. | GOV.UK focus states (S17); S6 | On a painting (the page's head, the round buttons over a sky), the focus ring is white with a dark halo outside and inside it. |
| C11 | Words over a picture need contrast at the worst spot. *"provide a high enough contrast for the worst-case background image and text placement."* | NN/g, Text over images (S14) | When the real sun sits within about 24 px of the head's words (from about 10 to 3 on a clear day), it's drawn veiled, as through cloud. It stays where it really is. |

## Underlines

| # | Rule | Source | In this app |
|---|---|---|---|
| U1 | Underline what you can tap, and nothing else. *"Reserve underlining for links."* Never underline for emphasis. | NN/g (S11); GOV.UK (S15); Butterick (S29); Baymard (S36); NZ Government: *"Never use underline to emphasise your text because underline is used to indicate hyperlinks"* (S42) | Already true, with one gap filled: the temperature on Home (a tap that switches °F and °C) is underlined now. |
| U2 | Size the line with the text. *"It is recommended to use em units so the offset scales with the font size."* GOV.UK moved its line away from the letters because *"Most browsers make the line too thick and too close to the bottom of the text."* | MDN (S19, S20); GOV.UK (S16); Chrome: 0.06 to 0.1 em thick, 0.15 to 0.25 em below, never under 1 px (S21) | Every underline is `max(1px, .07em)` thick and `.26em` below. At 15 px that's today's 1 and 4 px; with big text it grows. Find's big sentence: `max(2px, .075em)`, `.22em` below. |
| U3 | An underline that's the only clue needs 3:1 against the page. | WCAG 1.4.11 (S6); F73 (S2) | Find's sentence in Light: its line is ink at 65% (4.8:1), coral and mint at 78% (3.6 to 3.9). In Dark, coral at 62%. The usual line is mute: at least 4.85:1. |
| U4 | Solid for links, dotted for terms. *"dotted for terms and abbreviations"*; *"Dotted and wavy lines need a little more room than solid ones."* | Chrome (S21) | Taps that explain why (the weather, the crowd) have a dotted line, a little thicker and lower so the dots show. Taps that go somewhere or do something stay solid. The tour already says "Tap underlined words, like the crowd or the weather, for why." |

## Type: bold, italics, capitals

| # | Rule | Source | In this app |
|---|---|---|---|
| T1 | Bold the one phrase a sentence is about, and little else. *"use bold and italic as little as possible"*; *"Do not bold just to strengthen your tone, as it can slow down scanning and cause confusion."* | Butterick (S28); NN/g, Formatting (S35); Apple: *"Adjust font weight, size, and color as needed to emphasize important information"* (S37) | The answer first, in bold (DESIGN.md's rule), and only that: one bold or colored lead a sentence. Bold is semibold (600), Apple's "emphasized" weight for body text. In list rows (Find), the time is ink at 500, between the name and the rest. |
| T2 | No italics. *"If you're using a sans serif font, skip italic and use bold for emphasis."* Italics *"make the words harder to read — especially for people who have poor eyesight and dyslexia."* | Butterick (S28); NZ Government (S42); Dyslexia Style Guide (S41) | None anywhere (`em` and `i` are set upright). A quote from an event's page is in quotation marks, not italics. |
| T3 | No ALL CAPS for reading. Caps are *"fine for less than one line"* and then get *"5–12% extra letterspacing"*; *"Lowercase letters don't ordinarily need letterspacing."* | Butterick, All caps (S33), Letterspacing (S34); Baymard (S36); S41 | None today. Inter's own tracking stays: a little tighter as the size grows (-.022em at 34 px, about 0 at 13 px). |
| T4 | Sentence case for everything the app writes. | GOV.UK moved its tags to sentence case in 2023 (S39); USAGov (S45) | Already so: buttons, tabs, headings, tags. Event names keep their own capitals. |
| T5 | A short type scale; hierarchy by size, then weight; no light weights. *"Your product will likely not need all 15 default styles."* *"In general, avoid light font weights."* | Material 3 (S38); Apple (S37) | Six sizes (34, 27, 20, 17, 15, 13) and four weights (400 to 700). Unchanged. |
| T6 | No strikethrough. *"strikethrough text (`<s>`) doesn't get read out by screen reader software."* | tempertemper (S40) | None today (the `s` in the month's days is a plain count). A changed time or price is said in words. |
| T7 | Tags show a status, sparingly, in sentence case and a regular weight; color only for status that needs you. | GOV.UK Tag (S39); Carbon (S22) | **New** on a setting: ink on the quiet fill, weight 500, no green (it's not news that something works, and it needs nothing). |
| T8 | Show the search words in the results, by weight. *"Highlight search terms in the results."* | ODPHP, Health Literacy Online (S44) | A match is bold ink, never mint and never a filled box (a box means you can press it). In Find a setting's results, a name that holds the match is regular around it, so the match stands out. |

## Not followed, and why

- **A percentage cap on bold** (NN/g's 30% for long articles, S35; Baymard's 10%, S36). The app's screens are short and every sentence leads with its answer. The rule here is per sentence: one bold or colored lead.
- **"Avoid using bold"** (NZ Government, S42). Too strict for an app whose rule is *Say the answer first*. NN/g, Butterick and Apple all allow sparing bold.
- **Dark words on a light (not white) page, and no red with green** (Dyslexia Style Guide, S41). Dark is the default look, and Light's pages are tinted already; its panels stay white. Mint and coral stay: each always comes with words and bold (S43), they differ by lightness, and the audit found 19 to 24 apart for normal eyes.
- **A highlight behind words** (Baymard, S36) **and a softer underline that firms up on hover** (Chrome, S21). Here a filled shape means you can press it, and a phone has no hover.
- **Links never change data** (Carbon, S24). The app's sentences keep their small, undoable taps (Undo, Take it back, Going) as underlined words, where they're said. NN/g's "underline means you can tap it" still holds.
- **The audit's Light tan `#703F0E`** (tweak 5). With the deeper Light coral of tweak 7, the two would be only 2.3 apart for protan eyes (they were 2.9). `#562B02` (oklch .34 .08 58) is 10.1 apart for protan and 16.0 for deutan eyes, 9.47:1 or more on every page, and still 13.6 from ink for protan eyes, so her day bars don't look like a plan's. In Light it reads as a deep brown, as mint reads as a deep green.
- **"Or make the temperature hold-only"** (tweak 4). It's underlined instead: a tap that works should look like one.
- **A list where every row differs** (Find's "Needs a small change"). Carbon would color the group once (S22), but each row's coral words ("Cuts into the nap.") are the same words that are coral on that event's own page, and C1 comes first. They stay coral; that part of Find is below the first screen.
- **Required fields in coral** were on the audit's list of coral's jobs. They stay: an empty field you must fill is "needs you now", and it's only coral until it's filled.

## Numbers, before and after

Contrast, worst case (the text needs 4.5 to 1; an underline or a state, 3). "Token" means over all 24 paintings (Dark, Light) and 25 wallpaper hues (Phone colors); "pixels" means measured on the stand-in's screens, at the 5th-percentile pixel behind a word.

| What | Before | After |
|---|---|---|
| Notifications while paused, the words on its line (pixels; Light / Dark) | 2.25 / 2.58 | 5.35 / 6.73 |
| Gray words on a paused or called-off line (token; Light / Dark) | 2.3 to 3.1 / 2.8 to 3.9 | 4.85 / 5.28 |
| Coral on a past stop, Light (pixels; token) | 4.14; 3.7 | 7.41; 6.53 (it's soft now) |
| A called-off plan's name, Light (pixels; token) | 4.39; 4.17 | soft: 6.53 or more |
| "Feels like…" over the sun on a clear day, 10 AM to 2:30 PM (pixels) | 2.74 | 5.33 |
| Light: meaning colors at the top of a page (token) | 4.68 to 4.82 | 5.32 to 9.47 |
| Find's underline in Light: ink; coral; mint (token) | 2.53; 2.10; 2.07 | 4.85; 3.70; 3.64 |
| Find's coral underline in Dark (token) | 2.81 | 3.59 |
| The star that's on, in Light (token) | 2.82 | 4.32 |
| Tan and coral apart, for protan / deutan eyes (Dark) | 3.7 / 5.0 | 9.3 / 11.6 |
| Tan and coral apart, for protan / deutan eyes (Light) | 2.9 / 1.6 | 10.1 / 16.0 |

How much is in a meaning color (pixels, the first screen): Find 17.3% → 5.2%, Plans 9.5% → 5.9%, Our week 15.0% → 11.7% (its whole page 9.1% → 5.1%). Home, an event and Settings are unchanged (5 to 7.5%).

## Sources added for type

| # | Source | Quote | Link |
|---|---|---|---|
| S32 | Butterick's Practical Typography, Bold or italic | "Bold or italic—think of them as mutually exclusive." "Rule #2: use bold and italic as little as possible." "If you're using a sans serif font, skip italic and use bold for emphasis." | https://practicaltypography.com/bold-or-italic.html |
| S33 | Butterick's Practical Typography, All caps | Fine for less than one line; caps always get letterspacing; not for emphasis | https://practicaltypography.com/all-caps.html |
| S34 | Butterick's Practical Typography, Letterspacing | "you always add 5–12% extra letterspacing to text in all caps or small caps." "Lowercase letters don't ordinarily need letterspacing." | https://practicaltypography.com/letterspacing.html |
| S35 | Nielsen Norman Group, 5 Formatting Techniques for Long-Form Content (Wang and Chan, 2023) | "Use bolding and highlighting selectively and sparingly." "Do not bold just to strengthen your tone, as it can slow down scanning and cause confusion." | https://www.nngroup.com/articles/formatting-long-form-content/ |
| S36 | Baymard Institute, Scannability: How to Highlight Text on the Web (Holst) | "underlining should be reserved for links." "When uppercasing multiple consecutive words the sentence immediately gets very difficult to read." "max 10% of your content should be highlighted." | https://baymard.com/blog/highlighting-text-online |
| S37 | Apple Human Interface Guidelines, Typography | "Adjust font weight, size, and color as needed to emphasize important information and help people visualize hierarchy." "In general, avoid light font weights." | https://developer.apple.com/design/human-interface-guidelines/typography |
| S38 | Android Developers, Material Design 3 in Compose | "display, headline, title, body, and label." "Your product will likely not need all 15 default styles from the Material Design type scale." | https://developer.android.com/develop/ui/compose/designsystems/material3 |
| S39 | GOV.UK Design System, Tag | "Tags are only used to indicate a status." "The more you add, the harder it is for users to remember them." "Do not use colour alone to convey information." 2023: "Updated tag text to be a larger size, regular weight and use sentence case." | https://design-system.service.gov.uk/components/tag/ |
| S40 | tempertemper (Martin Underhill), Be careful with strikethrough (2021) | "strikethrough text (`<s>`) doesn't get read out by screen reader software." | https://www.tempertemper.net/blog/be-careful-with-strikethrough |
| S41 | Dyslexia Style Guide (BDA New Technologies Committee; copy from Wigan Council) | "Avoid underlining and italics: these tend to make the text appear to run together. Use bold instead." "AVOID TEXT IN BLOCK CAPITALS" | https://www.wigan.gov.uk/Docs/PDF/Business/Professionals/SEN/HEFA/Dyslexia-Style-Guide.pdf |
| S42 | New Zealand Government, Content design guidance: Formatting | "Use bold sparingly, and never use italics or underline to emphasise web content." "Do not use italics." | https://www.digital.govt.nz/standards-and-guidance/design-and-ux/content-design-guidance/formatting/ |
| S43 | W3C, WCAG Technique G182 | "The intent of this technique is to provide a redundant visual cue for users who may not be able to discern a difference in text color." | https://www.w3.org/WAI/WCAG21/Techniques/general/G182.html |
| S44 | ODPHP, Health Literacy Online, 6.6 | "Highlight search terms in the results." | https://odphp.health.gov/healthliteracyonline/simplify-navigation-and-search/display-search-results-clearly |
| S45 | USAGov, Making the case for sentence case (2023) | Readability evidence "appeared to be mixed"; sentence case "may make sense for longer strings of text"; avoid title case for readers with dyslexia. | https://cms.usa.gov/blog/2023/09/making-the-case-for-sentence-case |

## The audit's sources

| # | Source | Quote | Link |
|---|---|---|---|
| S1 | WCAG 2.2, Understanding 1.4.1 Use of Color | "Color is not used as the only visual means of conveying information, indicating an action, prompting a response, or distinguishing a visual element." | https://w3.org/WAI/WCAG22/Understanding/use-of-color.html |
| S2 | WCAG 2.2, Failure F73 | "Link underlines or some other non-color visual distinction are required" | https://www.w3.org/WAI/WCAG22/Techniques/failures/F73 |
| S3 | WCAG 2.2, Technique G183 | "the contrast ratio between the link text and the static text must be at least 3:1." | https://w3.org/WAI/WCAG22/Techniques/general/G183 |
| S4 | WCAG 2.2, Understanding 1.4.3 Contrast (Minimum) | "the computed values should not be rounded (e.g., 4.499:1 would not meet the 4.5:1 threshold)" | https://w3.org/WAI/WCAG22/Understanding/contrast-minimum.html |
| S5 | WCAG, Understanding 1.4.6 Contrast (Enhanced) | "users with vision loss equivalent to approximately 20/80 vision" | https://www.w3.org/WAI/WCAG21/Understanding/contrast-enhanced |
| S6 | WCAG 2.2, Understanding 1.4.11 Non-text Contrast | "any visual information necessary to indicate state, such as whether a component is selected or focused" | https://w3.org/WAI/WCAG22/Understanding/non-text-contrast |
| S7 | Apple Human Interface Guidelines, Color | "Avoid using the same color to mean different things." | https://developer.apple.com/design/human-interface-guidelines/color |
| S8 | Android (Material), Color for mobile | "Be consistent with the meaning of color–if you establish a pattern, repeat it throughout the app." | https://developer.android.com/design/ui/mobile/guides/styles/color |
| S9 | Material 3, Color roles and tokens | "Error-Red is used to indicate critical issues as error, delete, and anything related to emergency." | https://developer.android.com/design/ui/wear/guides/styles/color/roles-tokens |
| S10 | Google, Material dark theme codelab | "More saturated colors tend to visually 'vibrate' against darker backgrounds, making them harder to read." | https://codelabs.developers.google.com/codelabs/design-material-darktheme/ |
| S11 | Nielsen Norman Group, Guidelines for visualizing links | "Reserve underlining for links." | https://www.nngroup.com/articles/guidelines-for-visualizing-links/ |
| S12 | Nielsen Norman Group, Using color to enhance your design | "Reserve the accent color for what you want to stand out the most on your page." | https://www.nngroup.com/articles/color-enhance-design/ |
| S13 | Nielsen Norman Group, Error-message guidelines | "never use exclusively color or animation to indicate errors." | https://www.nngroup.com/articles/error-message-guidelines/ |
| S14 | Nielsen Norman Group, Text over images | "provide a high enough contrast for the worst-case background image and text placement." | https://www.nngroup.com/articles/text-over-images/ |
| S15 | GOV.UK Design System, Links | Links are underlined by default; drop the underline only where the context already says it's a link (paraphrase). | https://design-system.service.gov.uk/styles/links |
| S16 | GOV.UK design notes, Making links easier to see and read | "Most browsers make the line too thick and too close to the bottom of the text." | https://designnotes.blog.gov.uk/2021/07/07/making-links-easier-to-see-and-read-on-gov-uk |
| S17 | GOV.UK Design System, Focus states | "When links are focused, they have a yellow background with a black bottom border." | https://design-system.service.gov.uk/get-started/focus-states |
| S18 | GOV.UK Design System, Warning text | "Use the warning text component when you need to warn users about something important" | https://design-system.service.gov.uk/components/warning-text |
| S19 | MDN, text-underline-offset | "It is recommended to use em units so the offset scales with the font size." | https://developer.mozilla.org/docs/Web/CSS/text-underline-offset |
| S20 | MDN, text-decoration-thickness | "A percentage inherits as a relative value, and so therefore scales with changes in the font." | https://developer.mozilla.org/en-US/docs/Web/CSS/text-decoration-thickness |
| S21 | Chrome for Developers, Custom text decorations | "dotted for terms and abbreviations, and wavy for annotations such as errors." "Dotted and wavy lines need a little more room than solid ones." | https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/custom-text-decorations |
| S22 | IBM Carbon, Status indicator pattern | "Avoid using status indicators when no user action is required." | https://carbondesignsystem.com/patterns/status-indicator-pattern |
| S23 | IBM Carbon, Color overview | "Additional colors are used sparingly and purposefully." | https://carbondesignsystem.com/elements/color/overview/ |
| S24 | IBM Carbon, Link usage | "Do not use links for actions that will change data or manipulate how it is displayed, change a state, or trigger an action." | https://carbondesignsystem.com/components/link/usage/ |
| S25 | Atlassian Design System, Color | "Don't use an accent when the color has semantic meaning." | https://www.atlassian.design/foundations/color |
| S26 | Tableau, Examining the rule "don't use red and green together" | "almost anyone can tell the difference between a very light color and a very dark color." | https://www.tableau.com/blog/examining-data-viz-rules-dont-use-red-green-together |
| S27 | Smashing Magazine, A practical guide to designing for colorblind people (2024) | "Use any 2 colors as long as they vary by lightness." | https://smashingmagazine.com/2024/02/designing-for-colorblindness |
| S28 | Butterick's Practical Typography, Bold or italic | "if everything is emphasized, then nothing is emphasized." | https://practicaltypography.com/bold-or-italic.html |
| S29 | Butterick's Practical Typography, Underlining | "In a printed document, don't underline. Ever." | https://practicaltypography.com/underlining.html |
| S30 | Adrian Roselli, On link underlines | "I recommend you underline links in your body content." | https://adrianroselli.com/2016/06/on-link-underlines.html |
| S31 | Adobe Spectrum, Using color | Avoid unnecessary color, so important actions, states and messages stand out; don't use color alone (paraphrase). | https://spectrum.adobe.com/page/using-color |

## How it was checked

- The audit's own method, run again on 3.9: the stand-in phone at 412 × 915, every word's color against the pixels behind it (with the words hidden), and the token math over every painting's and wallpaper's hue.
- Faded words on real pages: an event's line with stops made past and one called off, and the notifications page while paused.
- The head on Home over a clear sky from 9 AM to 3:30 PM, where the sun moves behind the words.
