# Tab Snooze

Firefox extension (Manifest V2, vanilla JS, no build step) that closes a tab and reopens it at a later time. The README has the user view.

## Check

```sh
pnpm dlx web-ext lint --source-dir . --ignore-files upgrade.sh README.md RELEASING.md CLAUDE.md LICENSE .gitignore .github --self-hosted --warnings-as-errors
```

There are no tests. CI runs the same lint, so a lint warning stops a release. Do not set `innerHTML` with values from tabs, settings or imports. Build the DOM with `textContent` instead.

## Release

- GitHub Actions signs on AMO (unlisted) and publishes a GitHub release on each merge to `main`. See `RELEASING.md`.
- Repository secrets: `AMO_JWT_ISSUER`, `AMO_JWT_SECRET`. It is the same AMO pair as `mihazip/tabexporter` and `mihazip/4chan-captcha`.
- Installed copies update from `releases/latest/download/updates.json`. The repo must stay public, or Firefox cannot read that file.

## Gotchas

- Keep the add-on ID `tab-snooze@ffaddons.local`. A new ID loses the stored snoozes of existing installs.
- This add-on came from the old `ffaddons` repo, which is deleted. AMO already has signed versions from that time.
