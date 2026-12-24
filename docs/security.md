<sub>[Iris](../README.md) / [Docs](README.md) / Security</sub>

# Security

A card is markup an agent wrote. Its expressions run in an interpreter with no `eval`. It reads the thread's files, bb's own data for the thread and what other plugins publish to cards, and it makes no network requests of its own.

**On this page**

- [Expressions](#expressions)
- [Files](#files)
- [bb data and plugin feeds](#bb-data-and-plugin-feeds)
- [Network](#network)
- [Pages and apps](#pages-and-apps)
- [Known limit](#known-limit)

## Expressions

Expressions run in a tree-walking interpreter: no `eval`, no globals, no prototype access, and a step budget per evaluation. Only functions Iris registers can be called.

## Files

`load()`, `<Snippet>` and `<Image>` read only:

- the thread's workspace,
- its thread storage,
- sibling threads' storage folders in the same project.

They read through the plugin's server, up to 8 MB, with symlinks resolved against the allowed root.

Players, PDFs and fonts stream through a bb preview lease scoped to that same root, which bb checks on every request and which expires after an hour.

## bb data and plugin feeds

Files are not all a card reads:

- `load("bb:<source>")` reads bb's own data through the plugin's server: the card's thread and its terminals, the threads it started, its project's threads, worktrees, branch and pull request, and this bb's plan usage, machines and installed plugins. It never lists another project's threads. Every source is on [Live data](live-data.md#every-bb-source).
- `load("plugin:<id>/<name>")` reads what an installed plugin publishes for cards under its `/iris/` routes, fetched from bb itself and capped at 4 MB. Any card in any thread can read such a feed, so its author decides what goes in it ([Plugin authors](plugin-authors.md#what-to-keep-out-of-a-feed)).

Both only read. A feed is fetched with a plain GET, and no `bb:` source changes anything.

## Network

Cards make no network requests of their own. A web image or media file loads only when its full URL is written in the block.

With `webLookups` on (the default), Iris's server looks up map places and tiles (OpenStreetMap, Photon) and photos (Wikimedia Commons) for `<Map>` and `<PhotoSearch>`, so the place names and search words written in those cards reach those services. Turn `webLookups` off to keep every card offline ([Settings](settings.md)).

## Pages and apps

```` ```iris-app ```` pages and ```` ```iris-react ```` apps run in a sandboxed iframe with an opaque origin and a no-network content policy injected before any of their markup.

- Sending a message never happens from the page alone: Iris shows the exact text in a bar outside the frame, and only a click on its Send button sends it.
- A picker answer goes back at once only right after a click inside the page; any other answer waits in that bar.
- Insert, copy and open a link act only right after a click inside the page.

## Known limit

> [!NOTE]
> A sandboxed page can still navigate itself, so it could send away data it already holds. It never holds anything the agent didn't put in the block.

<br>

<sub>Previous: [Settings](settings.md) · Next: [Development](development.md)</sub>
