# What leading designers say makes a screen look professional

**How to read this**
- **Cited Findings** were read in this task as search extracts, or for Linear 2026 as the fetch tool's summary of the whole page.
- **Prior** items are earlier knowledge, unchecked. Don't present them as sourced.
- **App** lines are my inference. Figures come from `app.css`, the 27 event pages captured so far ("typical" is the median) and the screenshot `ev-show-tickets.png` (the show page).
- "c." dates are the search tool's page age. Tufte's site also carries readers' posts.
- My fifth web call failed (query too long), leaving Rams, Wroblewski, Apple and Things as Prior only.

## 1. Boxes and borders

### Takeaway
Space and alignment come first, tone second, outlines last.

### Cited Findings
- **Outline less.** Adam Wathan and Steve Schoger's showcase tactic, on their book's site, cures a busy look by trading most outlines for distance, a change of tone or a soft shadow. [Refactoring UI, home page, undated](https://refactoringui.com/). **App:** a typical event page draws 24 outlined shapes.
- **Keep containers in reserve.** NN/g ranks the grouping tools: spacing first, then frames or tints only when it falls short, since they cost clutter. [Visual Hierarchy in UX: Definition, NN/g, c. Jan 2024](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/). **App:** each box must prove space failed.
- **Soften the lines that stay.** Growth had left Linear with dividers that often lacked a purpose. Its 2026 refresh kept fewer, at lower contrast, under the heading "Structure should be felt not seen." [A calmer interface for a product in motion, Linear, Charlie Aufmann and Maxime Heckel, 12 Mar 2026](https://linear.app/now/behind-the-latest-design-refresh). **App:** the closest precedent; Linear is dense too.
- **Let position draw the grid.** Alignment can carry a grid that is never drawn, which a passage on Edward Tufte's site uses to argue against framing data. [Sparkline theory and practice, edwardtufte.com, undated, author not shown](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/). **App:** set icons and text on one left edge, then drop the frames.
- **A box announces a new subject.** Framing changes what people think belongs together: survey respondents read one section as two topics when it spilled into a second box, until the boxes went. [Information Design in Surveys, edwardtufte.com, undated, author not shown](https://www.edwardtufte.com/notebook/information-design-in-surveys/). **App:** fit, leaving time and ages answer one question (can we go?), yet each has its own box.

### Inferences
A typical event page nests 6 outlined shapes inside others, repeating groupings already shown. Text in a nested row has lost 60 of 408 usable pixels (15%).

### Gaps
- Prior: Apple's Human Interface Guidelines page on boxes warns against nesting them and suggests padding and alignment instead. Verify this one first.
- Prior: Tufte's 1+1=3 effect is the extra shape that appears between two lines. Wroblewski sees each added line or box as competing with form fields. Rams wants the least design that does the job. NN/g finds cards harder to scan than lists.

## 2. Hierarchy

### Takeaway
Make one thing loud by quieting the rest, captions first.

### Cited Findings
- **Captions are the fallback.** Wathan and Schoger's sample chapter blames label-and-value lists for screens where all facts come out at one volume. Self-explaining values leave room to raise the important one. [Labels are a last resort, Refactoring UI, undated](https://refactoringui.com/previews/labels-are-a-last-resort/). **App:** the show page has six equal captioned tiles, every value at 17px and one weight.
- **A caption that stays goes quiet.** The [same chapter](https://refactoringui.com/previews/labels-are-a-last-resort/) lets it recede through size, contrast or weight while the value keeps its strength. **App:** all 13 capital-label styles are weight 700 or 800, and section labels use four accent colors.
- **Attention is rationed.** Linear dims whatever only helps people get around, such as its sidebar, so the task area leads. [Linear, 2026](https://linear.app/now/behind-the-latest-design-refresh). **App:** title, time and place lead; tools recede.
- **Two big things at most.** Past two oversized elements, by NN/g's count, none stands out. [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/). **App:** title plus start time.
- **Gray makes layers.** A redesign on Tufte's site gets depth by fading supporting parts, as a map does. [Evidence presentations, edwardtufte.com, undated, author not shown](https://www.edwardtufte.com/notebook/evidence-presentations-at-the-leading-edge-of-serious-practice/). **App:** three ink tones could replace many boxes; a typical page shows 12 text colors.

### Inferences
Boxes have ranked facts backwards. On the show page the ticket price ends a 13px note while the weather gets a tile, and one calendar clash is stated three times.

### Gaps
Prior: Refactoring UI also advises weight and color before size, and toning down rivals instead of boosting the star.

## 3. Type

### Takeaway
Few sizes from a fixed scale, and few capitals.

### Cited Findings
- **Sizes come off a scale.** Robert Bringhurst makes a preset scale a condition of composing at all. [Rule 3.1.1, The Elements of Typographic Style Applied to the Web, undated](http://webtypography.net/toc). **App:** a typical event page has 12 text sizes; five or six would do.
- **Open up capitals.** Two typographers give nearly the same extra space: 5–10% of type size ([Bringhurst, rule 2.1.6](http://webtypography.net/2.1.6)) and 5–12% ([Matthew Butterick, Practical Typography, undated](https://practicaltypography.com/letterspacing.html)). **App:** already close, at 4–8%.
- **Keep lines readable.** Bringhurst's comfortable range is 45 to 75 characters. [Rule 2.1.2](https://webtypography.net/2.1.2). **App:** nested 14px text still fits about 57 at 448px and 43 at 360px, so line length is a weak argument against boxes.
- **Line up the digits.** Richard Rutter wants equal-width figures wherever numbers stack, with steady precision. [Designing Tables to be Read, A List Apart, c. Oct 2017](https://alistapart.com/article/web-typography-tables/). **App:** 30 rules set equal-width figures, but 1:45 PM sits above 2 PM, not 2:00.

### Gaps
Prior: Vignelli allowed a handful of typefaces and about two sizes per page. Refactoring UI prefers a hand-picked scale and about two weights; the app sets seven. Nothing reliable on Spiekermann.

## 4. Spacing

### Takeaway
Gaps do the grouping: wide between groups, tight within.

### Cited Findings
- **Distance shows kinship.** NN/g walks through a Spotify phone screen where three groups register at once, from wide gaps outside each set and tight ones inside. [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/). **App:** try 8px inside a group and 24px between, then try dropping the outer box.
- **The scale covers gaps too.** An A List Apart essay stretches Bringhurst's scale beyond type, to line height, margins and column widths. [More Meaningful Typography, c. May 2011](https://alistapart.com/article/more-meaningful-typography/). **App:** the stylesheet has 32 spacing values, including every whole number from 1 to 16. Try 4, 8, 12, 16, 24, 32, 48.

### Gaps
Prior: Refactoring UI says to start with too much space, use a fixed scale whose steps widen, and avoid equal gaps inside and outside a group.

## 5. Color

### Takeaway
Less color, softer grays. One source only.

### Cited Findings
- **Take color out.** Linear's refresh dropped tinted tiles behind team icons, used fewer and smaller icons, and swapped bluish grays for a warmer, less saturated one. [Linear, 2026](https://linear.app/now/behind-the-latest-design-refresh). **App:** six accent colors each appear 28 to 57 times in the stylesheet, and gold marks both Get tickets and Plan it.

### Gaps
Prior: Refactoring UI wants eight to ten grays, one or two main colors, other hues only for meaning, and one solid button per screen. Material Design softens accents on dark surfaces, because saturated ones vibrate.

## 6. Craft

### Takeaway
Polish is described as regular subtraction.

### Cited Findings
- **Prune as routine.** Clutter, by Linear's account, is nobody's decision: sensible additions pile up until a product feels crowded. [Linear, 2026](https://linear.app/now/behind-the-latest-design-refresh). **App:** a release that adds a box should remove one.
- **Same thing, same place.** That [same refresh](https://linear.app/now/behind-the-latest-design-refresh) set out to return share and copy-link to predictable spots. **App:** one action bar, in one order, for every event type.
- **Beauty is a by-product.** Linear's Karri Saarinen puts careful working first, with good looks as its result. [Craft and beauty, Stripe Sessions, 2024](https://stripe.com/en-li/sessions/2024/craft-and-beauty-the-business-value-of-form-in-function). **App:** make polish a habit.
- **Limits unify.** Airbnb's design language grew from Saarinen's case for one shared system, Figma's blog reports. [This Twitter storm, Figma, undated](https://www.figma.com/blog/this-twitter-storm-shows-design-systems-are-still-up-for-debate/). **App:** one card pattern for all event types.

### Inferences
Nested corners share a center only when the inner radius equals the outer radius minus the gap: about 5px inside the 22px section box. Inner boxes use 14 or 22px.

### Gaps
Nothing checked on optical alignment. Prior: Apple calls matched corners concentricity, and Things hides a to-do's extra fields until needed.

## 7. Amateur tells

### Takeaway
Of what I read, over-outlining is named most often.

### Cited Findings
Sources are linked above; bold gives the app's status.
- Too many outlines: Refactoring UI, NN/g, Linear, Tufte's site. **Yes.**
- Every fact at one volume: Refactoring UI, Linear. **Yes.**
- Sizes without a scale: Bringhurst. **Yes.**
- Tinted icon tiles: Linear. **Yes.**
- Over two oversized elements: NN/g. **Check the home screen.**
- Actions that move around: Linear. **Check.**
- Tight capitals: Bringhurst, Butterick. **No.**
- Digits that don't line up: Rutter. **Mostly no.**

### Gaps
Prior: boxes in boxes and mismatched corners (Apple); gray text on colored panels, every button solid (Refactoring UI); bright accents on dark (Material).
