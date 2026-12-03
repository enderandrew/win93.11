# Phase 8.4 — Windows 93.11 release staging

The integration workflow pins JSPaint to the successful CI commit
`17e41baafa533a5e09ff1135edcff9672a8a4f27` (JSPaint CI run 47038033839).
It builds the optimized Windows 93 profile, replaces the embedded application
in a disposable checkout, and publishes a compressed artifact. Normal push runs do not commit generated assets. A manual workflow dispatch with
commit_assets enabled can publish the validated directory to the integration
branch only. Neither mode deploys the site or merges branches.

## Release steps

1. Check the integration workflow results and download the artifact.
2. Extract JSPaint into a staging directory. Replace only
   `c/programs/editors/JSPaint/` with that complete directory, preserving
   unrelated applications and user data. Review deletions and the source
   revision marker.
3. Rebuild the desktop system archive and application/file catalogs with the
   site's existing packaging process. The changed desktop.js, dialog.js,
   App.js, shutdown.js and paintInvite.js must be present in the actual
   deployed release wherever they are cached. Do not merely regenerate the
   manifest for the old archive.
4. Run `node tools/generate-release-manifest.mjs` after generating 42.tar.gz.
   Publish the matching archive and manifest together.
5. Start the matching Paint93 daemon and Apache proxy on the staging origin.
   Test a fresh profile and an upgrade from an existing cached release.
6. Verify valid and invalid invitations, safe mode, explicit exec, Chess960,
   Open/Save As/overwrite/cancel, dirty close Cancel/Discard/Save, minimize,
   restore and restart/shutdown. Check that the room remains available and
   local backups survive normal close. Do not test destructive actions on
   production user data.

The automated invitation tests execute the same routing helper used by the
desktop. Full desktop boot and real virtual filesystem integration are still
release gates; a passing helper test alone does not prove them. The build artifact is staged until the explicit asset synchronization job succeeds.

## Automated asset synchronization

Open Actions > JSPaint integration validation > Run workflow. Select
jspaint-phase5-integration and enable commit_assets. The workflow builds and
validates first, then makes a separate fast-forward commit restricted to the
embedded JSPaint directory. Review that commit. This does not regenerate the
system archive or catalogs; those remain separate release steps.

Validated artifact from the first staging run:
https://github.com/enderandrew/win93.11/actions/runs/47041250795/artifacts/15687378740

Daemon deployment guide:
https://github.com/enderandrew/jspaint/blob/phase1-reliability/docs/paint93-release.md
