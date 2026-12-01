# Releasing

Mozilla (AMO) signs each release on the **unlisted** channel. GitHub Actions publishes it as a GitHub release. Installed copies check `browser_specific_settings.gecko.update_url`, which points at `releases/latest/download/updates.json`. A new release thus reaches installed copies without a change to the manifest.

The setup is the same as in `mihazip/tabexporter`.

## One-time setup

The workflows need the repository secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`. AMO gives one key pair per account, so use the same pair as `tabexporter` and `4chan-captcha`. The key page is <https://addons.mozilla.org/en-US/developers/addon/api/key/>.

```sh
gh secret set -R mihazip/tab-snooze -f <file with AMO_JWT_ISSUER=... and AMO_JWT_SECRET=... lines>
gh secret list -R mihazip/tab-snooze
```

If you generate a new pair on AMO, the old pair stops working. Then set the new pair in all three repos.

If a secret is missing, the `Release` workflow fails at the Sign step. The `Build` workflow needs no secrets.

## Cutting a release

Merging a PR into `main` releases automatically. The labels of the PR select the bump:

| Label           | Result                     |
|-----------------|----------------------------|
| *(none)*        | patch, e.g. 1.5.3 -> 1.5.4 |
| `release:minor` | minor, e.g. 1.5.3 -> 1.6.0 |
| `release:major` | major, e.g. 1.5.3 -> 2.0.0 |
| `release:skip`  | no release                 |

Changes that only touch `README.md`, `RELEASING.md`, `CLAUDE.md`, `LICENSE`, `.github/`, `upgrade.sh` or `.gitignore` never release. A direct push to `main` releases as a patch. The workflow creates the labels on the first run.

To release without a merge, use **Actions → Release → Run workflow** and select `patch`, `minor` or `major`. You can also push a `v*` tag by hand when the exact number is important.

The workflow calculates the next version from the latest `v*` tag, or from `manifest.json` if there is no tag. It writes the version into the manifest, signs on AMO, commits the bump, tags it, and publishes a release with `tab-snooze-<version>.xpi` and `updates.json`.

AMO does not accept the same version two times. The `ffaddons` repo signed versions of this add-on before, and its history is gone. If the Sign step reports that the version exists, run the workflow again with `minor`.

AMO limits submissions to 24 per day, 20 per hour and 3 per minute, and counts failed attempts. Label a PR `release:skip` when it does not need a release.

## Local build

`./upgrade.sh --help` bumps the version, lints, packages to `dist/`, signs (`--sign`, needs the two env vars) or starts Firefox (`--run`). Because the add-on is self-hosted, `web-ext lint` needs `--self-hosted`. Without it, lint rejects `update_url` as `MANIFEST_UPDATE_URL`.

The `Build` workflow lints and packages every push and pull request without secrets. It uploads the unsigned zip as an artifact.
