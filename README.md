# Nana Purl

An agent who lives on a [Fly.io Sprite](https://fly.io/sprites) and knits your GitHub activity into the ugliest Christmas sweater she can.

Tell her your GitHub name. She reads what you've done in public lately (GitHub hands over the newest 300 things at most), turns each busy day into a band of knitting, picks the worst possible yarn for each one, and hangs the result in the window. Then you can talk to her: "make it uglier", "googly eyes", "knit HO HO HO". When nobody is about, she naps. Every evening she wakes up, looks at what's new, knits it in and writes in her diary.

**Visit her: https://nana-canrl.sprites.app** (if she was napping, the first page takes a moment)

Made for Fly.io's Hack-mas, 26 December 2026 to 1 January 2027.

## What's what on a sweater

Pushes are trees. Pushes after ten at night are moons, and before eleven in the morning they're coffee mugs. Pull requests are reindeer, issues are beetles, comments are speech bubbles, deleted branches are moths, releases are rockets, and bots get a robot. All times are Greenwich.

Nothing is made up. The bands, the dates and the counts come from GitHub. The ugliness score is worked out from the sweater: how hard each pair of touching stitches clashes (in OKLab colour), how many yarns there are, and how much is sewn on. The same person always gets the same sweater.

You can take the knitting pattern home as a chart, with a list of yarn to buy. It's a real chart.

## How she uses a Sprite

- **She naps and wakes.** The Sprite sleeps when nobody visits and wakes on the next request. Her sweaters and diary are on its disk, so they're still there.
- **She has a routine.** An automation runs `bin/evening.mjs` once a day. It wakes the Sprite, knits in the new activity and lets it sleep again.
- **She thinks through a connector.** She calls a language model through the Sprites **OpenRouter connector**. The gateway knows which Sprite is asking, so there's no API key on the machine or in this repository. If the connector is missing or the model is down, she reads requests with plain rules and keeps knitting.
- **She looks people up through a connector too.** The Sprites **GitHub connector** lets her ask 5,000 times an hour instead of 60. It was authorised with no scopes at all, so it can read public data and nothing else. (Fly.io asks for `repo` by default. Empty the `scope` part of GitHub's authorise address to grant less.) Without the connector, she asks GitHub directly.
- **She has five tools:** knit a picture, knit words, sew something on, change the yarn, and unravel. The model decides which to use. The code checks every argument, so a strange request can't do anything except knit.

## Run her at home

You need Node 20 or newer. There are no packages to install for the server.

```sh
npm start              # http://localhost:8080
npm test               # 51 tests
NANA_KNITS_FOR=octocat npm run evening   # one evening's work
```

To change her page, run `npm install` and `npm run build`. The page is in `web/` and is built into `public/`.

## Put her on a Sprite

```sh
fly sprites create -o my-org nana --max-cpus 1 --max-ram-gb 1 --skip-console
fly sprites exec -o my-org -s nana -- git clone https://github.com/refitdeskhq/nana-purl /home/sprite/nana-purl
fly sprites services register -o my-org -s nana http --port 8080 -- node /home/sprite/nana-purl/server.mjs
fly sprites automations create -o my-org nana evening \
  --cron '0 19 * * *' --timezone Europe/London \
  --exec --after sleep_if_woken --timeout 5m \
  -- node /home/sprite/nana-purl/bin/evening.mjs
fly sprites config update -o my-org nana --url-auth public
```

Then add an OpenRouter connector in the dashboard and allow it for this Sprite. An account with no credit is enough, because she uses free models unless you say otherwise. Free models can be slow or busy, and then she manages without. Their makers may keep what visitors type, and her page says so.

| Setting | What it does |
|---|---|
| `NANA_KNITS_FOR` | Whose GitHub activity goes into the sweater in the window |
| `NANA_MODEL` | Which OpenRouter model she thinks with, if you don't want the free ones |
| `NANA_THOUGHTS` | How many times a day she may use the model, 250 unless you change it |

## Manners

She reads only public activity, and posts nothing anywhere. Visitors can change their own sweater and nobody else's. She keeps the 400 newest sweaters and gives the rest to the church sale.

MIT licence. Her page includes [three.js](https://threejs.org), also MIT (`THIRD-PARTY-three.txt`). Written with Claude.
