# Starting code

The trickiest pieces of the plan, already worked out, so building starts from something that runs. **None of it is in the app.** Each file's first lines say where it goes.

| File | What | For | Tried |
|---|---|---|---|
| `options.js` | The option list and how one is changed; Find a setting; "what's bugging you"; what needs him; holding something; one day's nap | [Part 1](../../1-options.md), S1, S4, S10, S12 | On the stand-in phone, on top of 3.0's own code: 19 checks, with real touches for the hold |
| `opening.js` | The line that becomes the hill | [Part 3](../../3-icon-and-opening.md), I2 | On the stand-in phone, five moments of it (below); gone in 0.6 seconds |
| `Shutter.java` | The shutter over the emails: shut, lit, turning, round | [Part 2](../../2-widget.md), W3 | Compiled and drawn here with stand-ins for Android's drawing classes (below), not yet on a phone |
| `Dial.java` | The day around a circle | [Part 2](../../2-widget.md), W6 | The same |
| `Fence.java` | The day on the farm's fence | [Part 4](../../4-lock-screen.md), L2 | The same, on the app's own paintings at three screen sizes |

![The shutter lit, dark, half turned and round; the dial at two sizes; the fence by day, in snow and at dusk](tried-pictures.jpg)

![The opening at 0, 15, 35, 70 and 100 percent: the house's line rises and widens until it is Home's hill](tried-opening.jpg)

**Found while trying them:**

- White light on the fence is lost on snow. It got a dark edge, in every weather, so it looks the same all year.
- The opening's last moment lands exactly on Home's own line, because both ask `hillOf`. If Home's hill ever changes shape, this follows.
- A held button is still followed by a tap when the finger lifts. `options.js` swallows that one tap and no other.
