# FCS Board Dashboard

The board dashboard for Focused Community Strategies, built by Cerca Solutions. It is a static web page with no build step, hosted on GitHub Pages.

## Changing the content

The content lives in a Google Sheet FCS owns, **FCS Dashboard Data**. Edit the Sheet and the page shows the change the next time it is opened, usually within a few minutes. The Sheet's "How to edit" tab explains each tab.

The Sheet must stay shared as "Anyone with the link" can view. Everything in it is public. There is no backup copy here on purpose: if the page can't read the Sheet, it says so instead of showing old numbers.

## What's here

| Path | What it is |
|---|---|
| `index.html` | The page: layout, styles and drawing |
| `assets/sheet-loader.js` | Reads the Google Sheet. The Sheet's id and tab ids are at the top |
| `assets/brand/` | FCS brand kit from the 2022 brand guide (updated October 2025): logos, color and type tokens, and the web fonts under the SIL Open Font License |

Print this page prints what is on screen, with priorities open or closed as you left them. Print all pages prints every tab, one per page, letter landscape, with every priority opened.

## Moving the Sheet

If the Sheet is copied to another Drive, put the new Sheet's id and tab ids (the number after `gid=` in each tab's address) in `assets/sheet-loader.js`.
