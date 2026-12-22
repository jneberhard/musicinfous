- You must have Node installed to run the following commands.
  [WDD 330 Setup Environment](https://byui-cse.github.io/wdd330-ww-course/intro/)

### Common Workflow Commands

- `npm run lint` to run ESLint against your code to find errors.
- `npm run format` to run Prettier to automatically format your code.
- `npm run start` starts up a local server and updates on any JS or CSS/SCSS
- `npm run build` to build final files when you are ready to turn in.

### Music data

The app uses the free iTunes Search API and US iTunes song charts. No API key or
subscription is needed. `npm ci` installs dependencies; `npm start` serves the app
and its music API locally. `npm run preview` also serves the music API.

Production uses `netlify/functions/music.js`, with `/api/music` routed to that
function in `netlify.toml`. Deploy the complete project on Netlify, including
functions; hosting only the static `dist` folder will not serve music requests.

Chart artists are distinct artists in order of their first appearance in the top
100 songs, rather than a separate artist popularity chart. Genre choices match
the available iTunes charts; old Broadway links open the Soundtrack chart.
Song details show the catalog edition's release date. Biographies, play counts,
labels and MusicBrainz recording lists are no longer supplied.

Last.fm stopped serving this app's key with HTTP 403 / error 33 (Pro required).
The app no longer depends on Last.fm or MusicBrainz for loading music data.

`npm test` covers upstream failures, proxy validation, chart parsing and catalog
lookups. `npm run build` creates the production files.

### URL

https://musicinfous.netlify.app/
