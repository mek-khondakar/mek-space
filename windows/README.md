# MEK Space Updater for Windows

[Download MEK Space Updater.exe](https://raw.githubusercontent.com/mek-khondakar/mek-space/main/windows/MEK%20Space%20Updater.exe) · [Setup in English and বাংলা](../README.md#installation)

This is an optional, per-user companion for a single unpacked MEK Space folder in desktop Google Chrome. It needs Windows 10 or 11 with .NET Framework 4.8. The installer is a Windows GUI application without Authenticode. Windows may show an unknown publisher warning. Verify the download with `Get-FileHash -Algorithm SHA256 -LiteralPath '.\MEK Space Updater.exe'` against the published hash before running it.

## What changes

- Setup installs the helper and saves the selected path under `%LOCALAPPDATA%\MEK Space`. It registers `HKCU\Software\Google\Chrome\NativeMessagingHosts\com.mekkhondakar.mekspace` for the exact Chrome extension ID derived from the local folder. No administrator rights, startup tasks or resident process are required.
- Chrome asks for optional `nativeMessaging` access on the first connection. The extension sends only a status or update action and a version. Chrome supplies the caller origin. The helper has no command for executing shell commands, accepting a URL, or choosing a destination over messaging.
- During setup or a requested update the helper downloads the public main archive from GitHub over HTTPS. It verifies the release signature with its embedded RSA public key, checks SHA-256 for each listed runtime file, and stages those files only. It rejects mismatched versions and downgrades. The installer does not update itself. A new helper build requires a separate manual install.
- The old extension folder is renamed to a sibling ending in `.mek-backup-<id>` before the staged folder replaces it. This preserves the original path and keeps any extra files in the backup. Keep personal files outside the extension directory. Backups are retained and consume disk space. Chrome profile data is separate. Export your dashboard before the initial setup.
- If activation fails during the swap the original folder is restored when possible. After an interruption, rerun setup to recover a missing target. A later Chrome load error may require manual recovery. Close Chrome, rename the failed folder to a distinct name, move the backup into its original location and reload. No backup is automatically erased.
- The helper works with a dedicated, writable, local folder. Git checkouts, network paths and linked folders are unsupported. Keep the exact path and letter case. If connection fails, verify the loaded folder and rerun setup from Downloads. Other platforms and users who decline access can still use the ZIP.

## Release checklist

1. Bump versions in the manifest, update metadata, dashboard, scripts and tests. Add English and Bangla release notes. Test the final runtime. Avoid unreviewed runtime changes on main.
2. Use Node.js 20+ to sign the exact final files. Keep the private RSA key in protected storage outside the checkout. Only the release owner needs it. Never include it in a ZIP or Git commit.

```powershell
node windows/sign-release.cjs "C:\private\MEK-Space-PRIVATE-release-key.pem"
node windows/sign-release.cjs --verify
.\windows\build.ps1 -Test
```

3. Commit the runtime and `windows/release.json` together. An unsigned runtime edit will block verified installs until a signed catalog is published. Documentation-only changes do not need re-signing. Run the Node test suite with `node --test tests/*.test.cjs` in Bash.
4. For changes to the desktop helper run `./windows/build.ps1` from the repository root on Windows, verify the resulting EXE and update the SHA-256 values in both READMEs. Keep the public key and signing identity consistent. Replacing a lost signing key requires redistributing a helper with the new public key.

## Windows acceptance check

In a disposable Windows user profile, test both a fresh install and migration of a backed-up v4.3.0 folder. Load or reload it once. Connect from Settings. Before distributing a subsequent version, validate its signed package, use Update Now, reopen a new tab and check that saved settings and the new version are present. Test a denied permission, offline download and locked folder too. The automated tests cover the package and protocol separately from the interactive Chrome session.
