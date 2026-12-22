# Desktop program

`Desktop/` wraps the built game in Electron. The page has no access to the computer: a small bridge offers saves, window options and quitting. No network connection is opened by the game.

| Topic | Behaviour |
|---|---|
| Window | Windowed, maximised, full screen; resolution from the settings; F11 or Alt+Enter |
| Saves | JSON files in the user's data folder, written to a temporary file first, with one backup. Never in the program folder |
| Log | `logs/game.log` next to the saves; errors of the page and of the program |
| Crash | Offers to reopen; the last autosave stays on disk |
| Graphics reset | If the driver drops the picture, a notice offers to reload from the last autosave |
| Audio | Starts without waiting for a click |

## Compatibility

The self-test (`--smoke-test`) starts the packaged game, walks, checks that the picture has content, measures the sound of all seven stations, saves, reads the save and exits.

| System | Built | Self-test | Played by a person |
|---|---|---|---|
| Windows Server on GitHub's runner, x64, software rendering | Yes | Passed | No |
| Windows 10 and 11 desktop | Same file | Not run yet | Not yet |
| Ubuntu 22.04, Debian 12, Fedora, Arch in containers, x64, software rendering | Yes | Passed | No |
| macOS on Apple Silicon | Yes | Passed | No |
| macOS on Intel | Yes | Not run | No |

Results of workflow run 51046422898 (2026-12-22). The release workflow repeats them and stops on any failure.

A passing self-test on a server says nothing about graphics drivers or frame rate on a desktop computer.

## Releasing

1. Set the version in `Desktop/package.json` and `Prototype/package.json`, and write its section in `CHANGELOG.md`.
2. Run the `desktop` workflow by hand and read the self-tests.
3. Push the tag `vX.Y.Z`, or create the release with that new tag on the GitHub website. The workflow builds, tests, writes `SHA256SUMS.txt` and publishes the release. It stops if the tag and the version differ or any test fails.

Binaries are never committed. No paid service or signing certificate is used.
