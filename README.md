# Dhalogue

**Tap a tabla pattern. It answers with one of its own, made only from your strokes.**

![Someone taps "dha dha te te dha dha tun na" on the red drums. The teal drums answer, and each stroke of the answer has the colour of the part of the pattern it came from.](demo.gif)

[Try it](https://ayazai.github.io/dhalogue/), or download this repository and open `index.html`. Turn the sound on. [The demo with sound](demo.mp4) is 30 seconds.

You don't need to know any tabla. Tap something on the two drums, then stop. Your partner picks up your speed, turns your pattern around, and lands on beat 1. Then it's your turn again.

- **Show me one** plays a pattern for you.
- **Write one** lets you type it: `dha dha te te dha dha tun na`. Join strokes to play them faster (`dha tirakita dha`), and use `-` for a rest.
- **Keep time** gives you 16 beats, then your partner 16, at a steady speed.
- **Copy link** sends your pattern to someone else.

It all runs in your browser. There is no server, no account and no API key.

## How it answers

It isn't a neural network, and it wasn't trained on anyone's playing. It's a set of rules and a search. The only playing it knows is yours, from this visit.

It cuts your pattern into pieces, builds 600 possible answers, scores them and plays the best one. The rules are borrowed from the *kaida*, a form in which tabla players develop a theme:

1. **Only your strokes.** The one change allowed is taking the ringing bass away (*khali*, "empty"), so Dha becomes Na. Those strokes are drawn hollow.
2. **Keep the ending** when it turns the pattern around (a *palta*).
3. **Land on one.** An answer fills one 16-beat cycle, and its last stroke, always Dha, falls on beat 1 of the next. Often it gets there with a *tihai*: one phrase, three times. For a phrase of P steps with a rest of D between, that works when 3P + 2D is the number of steps to fill plus one.

The score prefers strokes in an order you've used, pieces from all over your pattern, and an answer that is neither a copy nor a stranger. It gets bolder as you go on, and avoids repeating itself.

`node --test test/test.js` makes 4,500 answers to random patterns and checks rules 1 and 3 on every one.

## What to be careful about

- **No tabla player has judged it.** I followed written descriptions of the form. Obeying the rules isn't the same as being musical, and some answers will sound wrong to someone who knows. If that's you, please open an issue and say what it should have played.
- **It's a tiny corner of the tradition.** A kaida has more to it than these rules, schools (*gharanas*) differ on names and strokes, and players learn this from a teacher over years. There are a handful of strokes here and one cycle, *tintal*, 16 beats.
- **Your timing matters.** With computer-made taps that were off by about 10 ms, it read every one of 2,000 patterns exactly right. At 20 ms that was 96%, and at 30 ms 77%. I haven't measured it with real people.
- Tested in Chrome, at computer and phone screen sizes. Not yet tried on a real phone, in Safari or in Firefox.

## People who did this before

- [Bol Processor](https://bolprocessor.org/modelling-improvisatory/) by Bernard Bel and Jim Kippen, from the 1980s, writes tabla improvisation as grammars, with musicians judging the results. It's still [being developed](https://github.com/bolprocessor/bolprocessor).
- [SawaalJawaab](https://dunya.compmusic.upf.edu/sawaaljawaab), a 2015 hack from the CompMusic project, is the closest I found. You speak the strokes aloud and it answers on tabla. It's no longer maintained.
- [Generative Rhythmic Models](https://core.ac.uk/download/4723923.pdf), Alex Rae's 2009 thesis, builds kaida variations by reordering pieces of a theme and choosing among them. That's the same basic idea as here.
- [Automated Generation of Classical Tabla Compositions Using Evolutionary Algorithms](https://hds2test.hebis.de/ulbda/EdsRecord/edseee%252Cedseee.11273369), a 2025 conference paper. I could only read its listing.

I learned the form from David Courtney's articles on [the kaida](https://chandrakantha.com/?p=16240) and [the tihai](https://chandrakantha.com/?p=16312), and from the [Uthan Benares blog](https://uthanbenares.blogspot.com/2017/10/what-is-kaida.html). Any mistakes are mine.

## Files

- `src/listen.js`: from the times of your taps to a pattern
- `src/answer.js`: the rules, the search and the score
- `src/bols.js`: the strokes and how they're spelled
- `src/sound.js`, `src/recordings.js`: the sound. Sources are in [`sounds/SOURCES.md`](sounds/SOURCES.md)
- `src/drums.js`, `src/app.js`: the drawing and the page

```
node --test test/test.js   # the rules
node test/timing.js        # the timing numbers above
node test/page.js          # plays the real page (needs playwright)
node build.js              # one file, dhalogue.html
```

## Credits

Drum recordings: dio_333 on Freesound, CC0. Typefaces: [Yatra One](font/yatra-one-OFL.txt) and [Mukta](font/mukta-OFL.txt), SIL Open Font License. Code is MIT.
