<sub>[Iris](../README.md) / [Docs](README.md) / Security</sub>

# Security

A card is markup an agent wrote. Its expressions run in an interpreter with no `eval`, it reads only the thread's files, and it makes no network requests of its own.

**On this page**

- [Expressions](#expressions)
- [Files](#files)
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

## Network

Cards make no network requests of their own. A web image or media file loads only when its full URL is written in the block.

With `webLookups` on (the default), Iris's server looks up map places and tiles (OpenStreetMap, Photon) and photos (Wikimedia Commons) for `<Map>` and `<PhotoSearch>`, so the place names and search words written in those cards reach those services. Turn `webLookups` off to keep every card offline ([Settings](settings.md)).

Data that other plugins publish to cards has its own rules: see [what to keep out of a feed](plugin-authors.md#what-to-keep-out-of-a-feed).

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
