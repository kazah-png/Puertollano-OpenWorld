# Update system

The desktop game can replace itself with a newer release. Nothing is downloaded or changed without a yes from the player, and a failed update leaves the version that worked.

## What the player sees

1. A few seconds after the menu appears the game asks GitHub, in silence, whether there is a newer release. Being offline is not an error.
2. If there is one: **Nueva actualización disponible**, with the installed and the new version, date and size, and three buttons: *Actualizar ahora*, *Más tarde* and *Ver novedades*. It is shown once per session. Settings has *Buscar actualizaciones* and a switch to turn the notice off.
3. The download shows its progress and can be cancelled. A cut one goes on from where it was.
4. *Reiniciar y actualizar* closes the game. It opens again by itself, says which version it is now, and saves and settings are the same.

## Parts

| File | Job |
|---|---|
| `Desktop/src/updater/core.cjs` | Rules without network or windows: versions, signature, manifest, choosing a package, archives, safe paths |
| `Desktop/src/updater/updater.cjs` | Service in the main process: asks, downloads, checks, prepares, hands over |
| `Desktop/src/updater/apply.cjs` | Installer. A separate process, run from a copy outside the installation, because a program cannot replace itself |
| `Desktop/src/updater/keys.json` | Public halves of the signing keys |
| `Prototype/src/update.js` | Dialog |
| `Tools/Release/manifest.mjs` | Writes and signs the manifest and builds the packages of changed files |
| `Tools/Release/keygen.mjs` | Creates a signing key |

The packaging did not change: the same folders that electron-builder has made since 0.0.1. The game is one file inside `resources/app.asar`, so an update between two versions with the same Electron is about 5 MB instead of about 130 MB.

## Trust

- Only published releases of `kazah-png/Puertollano-OpenWorld` count: never commits, drafts or releases without a signed manifest. Requests go over HTTPS to GitHub's own servers and nowhere else, also after a redirect.
- `update-manifest.json` lists version, channel, packages, and every file with its size and SHA-256. `update-manifest.sig` signs it with Ed25519. The game checks the signature with the keys it carries **before** reading the manifest, so a hash that came with the download proves nothing by itself.
- The private key exists only in the GitHub secret `UPDATE_SIGNING_KEY` and with the owner. `.gitignore` refuses `*.pem`.
- Archives with links, encryption, absolute paths or `..` are refused. Every unpacked file is compared with the signed list, again before installing and again after.
- Version numbers have to match in the tag, the manifest and the program. An older version is never installed.

## Installing and going back

The installer waits for the game to close, copies every file it is about to change to `.previous-version`, and only then swaps them, each with one rename, so there is never half a file. A journal records each stage. Then it starts the new version and waits until that version says it has loaded.

| What goes wrong | What happens |
|---|---|
| Damaged or altered download | Deleted, nothing installed |
| No room, no permission | Told before touching anything |
| A file cannot be replaced | All files go back, the old version opens |
| The new version crashes or never finishes loading | All files go back, the old version opens and says so |
| Power cut half way | The next start finds the journal and repairs the installation |

Saves, settings and logs live in the user's data folder, never in the installation. They are copied to `save-backups` before each update; the last three copies stay. Old saves are brought forward when they are opened: see [SAVES.md](SAVES.md).

## Systems

| System | State |
|---|---|
| Windows 10 and 11, 64 bits (zip) | Supported. Tested with packaged builds on GitHub's Windows Server, not yet on a desktop Windows |
| Linux 64 bits, `.tar.gz` folder | Supported and tested with packaged builds |
| Linux 64 bits, `.AppImage` | Written; replaces the single file. Not tested with a packaged AppImage yet |
| macOS | Tells about new versions but does not install them: without an Apple certificate the system would refuse the changed program |
| Browser file | No updates |

## Releasing

1. Change `version` in `Desktop/package.json`. It is the only source: the game, the menu, the settings, the log, the manifest and the tag check use it. Keep `Prototype/package.json` equal; a unit test compares them.
2. Add the section to `CHANGELOG.md`, and a short text for players in Spanish and English to `Tools/Release/player-notes.json`. That text is what the game shows under *Ver novedades*.
3. Tag `vX.Y.Z`. The workflow builds, tests on five systems, writes the manifest, signs it and publishes. Versions 0.x are pre-releases and use the `alpha` channel.

Without the secret the release is published all the same, but the game will not offer it. To set it up once:

```
node Tools/Release/keygen.mjs ../keys-of-the-game
```

Commit the change in `keys.json`, put the whole content of the `.pem` file in the repository secret `UPDATE_SIGNING_KEY` and keep the file somewhere safe. A new key needs one release signed with the old one that already carries the new public half.

## Tests

`Tests/updater.mjs` (37 checks) runs the rules, the service against a local copy of the GitHub interface, and the real installer on a small installation, with cut downloads, bad hashes, foreign signatures, full disks, failures half way and a killed installer. `Tests/updater-e2e.mjs` packages three real versions of the game, installs the first, presses the buttons of the dialog, and checks the second; the third crashes on purpose and has to be taken back. The workflow runs it on Windows and Linux.

## Large files

The Windows program carries its version inside, so it differs in every build although nearly all of it is the same. In a partial package such a file travels as `name.blocks`: only the 64 KB blocks that changed. The game puts it together with its installed copy and checks the result against the signed list before anything is touched. If the installed copy had been altered, the check fails and the game downloads the whole package instead.

### From 0.0.2 to 0.0.3 (26 December 2026)

`Tests/updater-published.mjs` was run on Linux with the 0.0.2 package downloaded from the release page, untouched, and a 0.0.3 candidate built from `main` and signed with the real key. The old game offered the new one, downloaded 5.2 MB instead of 123 MB, checked it with the key it was published with, installed it and reopened with the same save and settings. Without the signed list, without a connection and with a damaged download nothing changed. On Windows, the workflow runs the same installer code between packaged test versions; the published Windows package itself has not been updated in a test.

The 0.0.2 release was published without `update-manifest.json`, because the repository secret was not set then. A 0.0.2 installation can still update: what counts is that the **new** release carries the signed list.

0.0.3 was first published on 26 December 2026 without the list, because the secret was still missing. The owner added it the same day and the `desktop` workflow was run again with the tag `v0.0.3`: the release now carries `update-manifest.json`, its signature and the small packages from 0.0.1 and 0.0.2. The signature, the hashes of all the packages and a real update of the published 0.0.2 on Linux with those exact files (`--signed`) were checked.

### Correction: 0.0.2 and 0.0.3 cannot update by themselves

The first attempt on a real Windows computer (26 December 2026, 0.0.2) failed: the log of the game said `update check: Redirect was cancelled`. `net.fetch` of Electron does not support `redirect: 'manual'`, and the updater needs it to check every address it is sent to. The tests above passed because with a local feed the game used the `fetch` of Node, so **they did not prove that players could update, and the conclusions of the previous section only hold for the signature, the packages and the installer**.

0.0.4 uses `Desktop/src/updater/net.cjs` with both kinds of feed. Installed copies of 0.0.2 and 0.0.3 have the fault inside and nothing on the server can repair it: they need one download by hand.
