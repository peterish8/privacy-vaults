# Privacy vaults

A 3D word search about data privacy. **[Play it here](https://peterish8.github.io/privacy-vaults/)**

![A blue vault door whose face is a grid of letter tiles](og.png)

Every vault door is a grid of jumbled letters with one privacy question under it. Work out the answer, find it in the letters and drag across it. Each answer pulls back a bolt, and the last one swings the door open.

- **60 questions** on the GDPR, India's DPDP Act and everyday security terms, each with its source.
- **Smart levels:** quick, clean finds bring bigger grids (12 by 12 up to 20 by 20), more directions and harder questions. Hints and wrong picks ease it off. It is all plain rules in the page, with no AI and no server.
- **No sign-up and no tracking.** Progress is saved only in the player's browser, and the page loads nothing from other sites.
- Works by mouse, touch or keyboard, and falls back to a flat view where 3D isn't available.

It is a learning game, not legal advice.

## Run it

There is no build step. Serve the folder and open it:

```sh
python3 -m http.server 8000
```

## The files

| File | What it does |
| --- | --- |
| `questions.js` | The questions, answers, notes and sources |
| `engine.js` | The rules: grids, levels, scoring |
| `scene.js` | Everything in 3D |
| `sound.js` | The sounds, made in the browser |
| `main.js` | Screens, input and saving |
| `vercel.json` | Settings for hosting it on Vercel |

To add a question, copy a line in `questions.js` and change it. Answers can have up to 20 letters.

On a phone you can drag across a word or tap its first and last letter. The grid is sized so that its letters stay readable on small screens.

The site runs on GitHub Pages. A push to `main` updates it.

## Credits

- [three.js](https://threejs.org) r160, MIT licence, in `lib/`
- Rethink Sans and Red Hat Mono, SIL Open Font License 1.1, in `fonts/`
