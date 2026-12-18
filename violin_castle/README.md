# 🍭 Practice Island

Practice Island is Chloe and Cayden's music-practice game. Each player has
their own song cards, path, practice timer, breaks, sticker calendar, game
piece, and prize.

## Files to keep together

Put these three files in the same published folder in the GitHub repository:

- `index.html` — the game.
- `playlist.json` — the weekly songs for Chloe and Cayden.
- `README.md` — these instructions.

The songs in the first version of `playlist.json` are the sample songs from the
game. Replace them with the actual assignments.

## Put the game on GitHub Pages

If GitHub Pages is already set up for the repository, commit the three files
to the branch and folder that Pages publishes.

For a new Pages setup using a branch:

1. Add `index.html`, `playlist.json`, and `README.md` to the repository.
2. Open the repository's **Settings**, then **Pages**.
3. Under the build and deployment settings, choose to deploy from a branch.
4. Select the branch and folder containing the files, then save.
5. Open the published Pages address shown in the Pages settings.

Use the published game address, not the GitHub file-viewing page. Opening
`index.html` by double-clicking it on your computer may prevent the browser
from automatically reading `playlist.json`.

## Chloe's weekly playlist update

Chloe needs permission to edit the repository.

1. On GitHub, open the repository and select `playlist.json`.
2. Select the pencil icon to edit the file.
3. Change `week_of` to the first day of the new practice week, in
   `YYYY-MM-DD` format. For example: `"2026-12-21"`.
4. Update the songs under `Chloe` and `Cayden`.
5. For each song, set `importance` to a whole number from 1 to 5.
   This is the number of spaces the player's piece moves after practicing
   that song.
6. Select **Commit changes** and complete the commit to the branch used by
   the published game.
7. After GitHub Pages publishes the update, reload the game page. If the
   change does not appear yet, wait for the deployment and reload again.

The game checks `playlist.json` each time the page opens or reloads.

### Example song

A song entry looks like this:

    {
      "name": "Song name",
      "importance": 3
    }

There must be a comma between song entries, but no comma after the last entry
in a list. Keep the double quotes around names and dates. Each player needs
at least one song.

## What happens if practice has already started today?

The game keeps an already-started or completed day's cards and progress when a
new playlist is loaded. The new songs are used the next day.

To use the new songs immediately, open that player's profile and choose
**Settings → Restart my day**. This resets that player's moves for today.
Do this separately for each player who needs to start the new list today.

Changing the weekly playlist does not deliberately clear the sticker calendar,
prize settings, practice times, or previous days.

## Manual playlist loading

The game also keeps its **Load playlist** button under Settings. This lets
someone choose a compatible JSON playlist file from their device. Manual
loading changes the songs saved in that browser; it does not edit the GitHub
repository.

A manually loaded playlist stays in that browser until another playlist is
loaded or the published `playlist.json` changes. To share a weekly update
with other devices, edit and commit `playlist.json` on GitHub.

## Where progress is saved

Practice progress, stickers, times, settings, and prizes are stored in the
browser on the device being used. They do not automatically sync to another
device or browser. Clearing the browser's site data can remove this progress.

## Troubleshooting

- **A warning says the playlist could not load:** Check that `playlist.json`
  is beside `index.html` in the published folder and that the game is open
  from its GitHub Pages address.
- **The playlist has an error:** Check the quotes, commas, player names, and
  that every song has a name and an importance from 1 to 5.
- **The old songs appear:** Check that the commit is on the branch and folder
  published by GitHub Pages, wait for deployment, and reload the game.
  If a player has already started today, see the restart instructions above.
- **A different device has different progress:** Each browser stores its own
  progress; progress is not shared automatically.
