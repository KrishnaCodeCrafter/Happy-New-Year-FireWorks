# Christmas Kitten

An animated greeting with a name in it. Plain HTML, CSS and JavaScript; no build step.

## Run
Open `index.html` in a browser.

## Share
1. Put this folder online (for example drag it onto https://app.netlify.com/drop).
2. Open the web address, type a name, tap **Make their link**.
3. Send that link. It looks like `https://your-site/#to=Krishna&from=Krishna`, plus `&theme=newyear` for the New Year version.

## Link preview picture
Save `preview.png` in this folder. Once you know your site address, add this line inside `<head>` in `index.html`, then upload again:

    <meta property="og:image" content="https://your-site/preview.png">

## Change
`script.js`: the timeline is in `draw(t)`, the drawings in `kitten()` and `makeRoom()`, the greeting in `makeText()`, the music in `sound()`.
