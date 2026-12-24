<sub>[Iris](../README.md) / [Docs](README.md) / Working with cards</sub>

# Working with cards

What every card does in a thread, beyond its own content: how it fits narrow and wide chats, how its images open, how to copy it, and how to ask for one.

**On this page**

- [Ask for a card](#ask-for-a-card)
- [Take a card to the browser](#take-a-card-to-the-browser)
- [Tables at every width](#tables-at-every-width)
- [Images open full screen](#images-open-full-screen)
- [Copy a card as an image](#copy-a-card-as-an-image)
- [When part of a card is broken](#when-part-of-a-card-is-broken)
- [Apps](#apps)

## Ask for a card

**Show as an Iris card**, in a message's menu, asks the agent to redo that answer as a card. Select part of a message first to ask about just that part. The composer has the same command.

## Take a card to the browser

- **Open in the web playground**, in a card's toolbar, opens it in the [playground](https://vburojevic.github.io/bb-plugin-iris/#/play), ready to edit and share. The card's source travels after the `#` in the link, so no server sees it. Files and bb data the card loads stay on your Mac, so they show as pending there.
- **Iris: open the playground**, in bb's command palette, opens an empty editor.

## Tables at every width

- A table too wide for its space stacks into one block per row, headed by the row's number and name, with its status as a chip and its longest text under it.
- On a wide desktop chat it grows past the text column first, the way bb's own wide tables do.
- Values, subtitles and chart labels wrap instead of ending in an ellipsis.
- A Table that plainly holds checks and results, or numbers before and after, draws as [Acceptance](https://vburojevic.github.io/bb-plugin-iris/#/Acceptance) or [Delta](https://vburojevic.github.io/bb-plugin-iris/#/Delta). A Gallery of device screenshots draws as [Screens](https://vburojevic.github.io/bb-plugin-iris/#/Screens). `fit={false}` keeps them as they are.
- Status cards open with a one-line count and list what is blocked or waiting first. `order="given"` keeps your order.

## Images open full screen

Click any image in a card or a waiting picker and it fills the window.

- Every other image of that card is a key, a swipe or a thumbnail away, including the pictures of the variants you haven't picked and the tabs you haven't opened.
- Switch from "This card" to "Thread" to browse every image Iris shows on the page for that thread.
- A click or `Z` zooms around the pointer, and a drag moves the zoomed image.
- Escape closes the viewer, never the picker behind it.
- An image inside a `<Variant>` carries a Pick button, so you can choose the direction you're looking at.
- Where the picture's own surface does something else ([Compare](https://vburojevic.github.io/bb-plugin-iris/#/Compare), [Hotspots](https://vburojevic.github.io/bb-plugin-iris/#/Hotspots), [Annotate](https://vburojevic.github.io/bb-plugin-iris/#/Annotate), [MarkUp](https://vburojevic.github.io/bb-plugin-iris/#/MarkUp)), a button in its corner opens it.
- In `iris-app` and `iris-react` pages, a click on a picture that isn't part of a control does the same with the page's own pictures (its `data:` images). `data-no-view` on an element keeps the ones inside it to the page.

## Copy a card as an image

Every card's toolbar, and every pin, has **Copy as image**. The card is drawn to a PNG in your theme, without its toolbar, and put on the clipboard.

Where a page can't write images to the clipboard (some browsers, the phone app), the PNG is saved instead: a download on a computer, the share sheet on a phone.

Pages and apps (`iris-app` and `iris-react` blocks) run in a sandboxed frame the page can't read, so they don't copy as images.

## When part of a card is broken

A broken part shows a readable error with an **Ask to fix** button while the rest of the card renders.

## Apps

```` ```iris-react ```` and ```` ```iris-app ```` blocks run full React or HTML apps in a sandbox with no network, styled like native cards. What the sandbox allows, and when a page may send a message, is on [Security](security.md#pages-and-apps).

<br>

<sub>Previous: [Pins, alerts and the status card](pins.md) · Next: [Files and media](files-and-media.md)</sub>
