# Ghillie: plan and rules

Ghillie is CAMO's wallet. **Ghillie desktop v0.9** is a fork of Monero's desktop wallet (monero-gui, tag
`v0.18.5.4`, full upstream history kept for BSD-3 attribution), rebranded and restyled for CAMO. It ships for
mainnet launch on Dec 15, 2026 (Mac, Windows, Linux). Mobile and the remote-mining features come in 2027.

Owner: Gh0st (GitHub thedifference7717-sys). CAMO node repo: `thedifference7717-sys/camo`.
Design reference: Ghillie mockups https://claude.ai/artifact/RfFeusuAaxrHQnLayoFgVM

## Ground rules
- **Never change wallet cryptography or transaction logic.** All of it lives in libwallet, which comes from the CAMO
  repo (the `monero` submodule points at `thedifference7717-sys/camo`). Ghillie changes names, look, defaults and
  removes Monero-specific services. Nothing else.
- Keep Monero copyright headers and `LICENSE` (BSD-3). Add CAMO lines; never remove Monero's.
- **No fee on sends, ever** (an extra output would fingerprint Ghillie transactions). Show "Ghillie fee: 0 · never".
- **No fiat prices** and no third-party network calls by default (decided Nov 4): remove the Kraken/CoinGecko price
  fetch and the getmonero.org update checker.
- Look (decided Nov 4): retro but very readable. VT323 pixel font for headings, labels, big numbers, addresses and
  pixel buttons; Inter for body text; notched 4 px corners; dark pixel-camo texture on key cards; website colors.
  The Ghillie logo stays smooth (`camo/website/assets/ghillie-icon-512.png`), never pixelated.

## Work plan
1. **Plumbing**: `monero` submodule -> CAMO repo (pinned commit); app name, bundle id, binary name `ghillie`;
   builds on Linux in CI.
2. **CAMO network**: ticker XMR -> CAMO; `camo:` URIs only (`monero:` rejected, like the CLI wallet); address hints
   (mainnet `C...`, stagenet `Q...`); default ports 19741/39741; remove Monero remote-node lists and bootstrap nodes
   (add CAMO's when there are public ones); wizard text pointing to getmonero.org -> camocoin.org.
3. **Remove outside calls**: fiat price providers, updater (getmonero.org hashes), any other default network calls.
4. **Ghillie look**: fonts (VT323 + Inter, bundled, OFL), colors, notched corners, camo cards, logo/icons, Send page
   "Ghillie fee: 0 · never".
5. **Release**: GitHub Actions builds for Mac/Windows/Linux; later reproducible builds and signing with the CAMO
   release key (`5F1A 8350 C748 BC43 AD19  2472 AF13 7B28 E11A 0857`).

## Status
- Nov 11, 2026: repo created; upstream monero-gui `v0.18.5.4` history pushed to `main`.
- Nov 11: stage 2 and 3 edits (QML/C++ text and defaults only, **not yet compiled**): XMR -> CAMO in displayed text; 1-minute
  block math (unlock countdown, mining odds); restore-from-date uses CAMO chain start (mainnet 1797357600, stagenet
  1794427500); `camo:`/`camoseed:` URL schemes (Info.plist, Linux .desktop), only camo: links handled; address hints
  C.. / Q.. / K.. L..; default RPC ports 19741/39741/29741; app identity ghillie / org.camocoin.Ghillie / camocoin.org;
  fiat price providers removed and price setting hidden; update checker disabled and hidden; P2Pool removed (solo mining
  only; it downloaded p2pool from GitHub and mines Monero's chain).
- Next: stage 1 plumbing (submodule -> CAMO repo, binary/app name, Linux CI build), first compile, then the Ghillie look.
- Nov 12: first test build (Intel Mac, CI) opened a CAMO stagenet wallet through a local camod and showed the right
  balance (5.0 CAMO). Fixed: network detection used Monero address letters; now C / Q / K-L. To do: QML tests in CI,
  Apple-silicon build, binary name `ghillie`, Monero logo/title, balance text overlap, Windows installer, Ghillie look.
- Dec 5 (later): v0.9.1 = engine on CAMO **v1.0.1** (ead33d9, launch-day clock rule: mining opens 18:00 UTC).
- Dec 9: **Subscriptions** (left menu, under Send): saved weekly or monthly payments, the same rules as Ghillie for phones
  (`js/Subscriptions.js`, tests `node tests/subscriptions_test.js`, also in CI). Never automatic: when one is due the menu
  shows "(N due)" and a status message appears on opening the wallet; **Pay** opens Send filled in, and a send to that
  address and amount marks it paid for the week/month. Kept in the wallet's own cache (setCacheAttribute). For the next
  release after launch.
- Dec 8: v0.9.2 = Mac fix: the bundled `camod` was linked to Homebrew Boost (`/usr/local/opt/boost`), so the built-in node failed on Macs without Homebrew ("Daemon failed to start"). `macdeployqt` now also packages `camod` (`-executable=`), CI fails if any bundled binary links to `/usr/local` or `/opt/homebrew`, and the error text says `camod`.
- Dec 5: engine (submodule `monero`) moved to CAMO **v1.0.0** (efebe06ad). A `v*` tag now makes CI build all four
  desktop packages and open a DRAFT release with SHA256SUMS; sign it on the iMac (GPG + SLH-DSA), upload the
  signatures, then publish.
- Nov 12 (later): **v0.9.0 feature-complete for stagenet testing.** App is "Ghillie" (Ghillie.app / ghillie / ghillie.exe),
  Ghillie icons; look from the mockups (website palette, amber accent, Inter + JetBrains Mono body, VT323 pixel headings
  and balance, pixel-camo account card, GHILLIE title-bar logo); "Ghillie fee: 0 · never" on Send; Monero texts/links
  -> CAMO/Ghillie/camocoin.org; Donate -> CAMO public marketing wallet; logs ~/.camo, wallets Documents/Ghillie.
  Hidden for now: Simple mode (needs public CAMO wallet nodes; none yet) and create-from-hardware (Ledger/Trezor
  don't support CAMO). Mac CI uses OpenSSL 3 (Monero 0.18 TLS code doesn't build with OpenSSL 4).
  Tested locally (Linux, regtest chain): 15/15 QML tests (create, open, seed restore); wallet syncs and shows mined
  balance; **sent 5 CAMO from Ghillie, receiver got exactly 5.0** (fee 0.00123).
  Known (same as Monero's GUI): a wallet created by camo-wallet-cli and never synced is treated as new when first
  opened in Ghillie and skips existing blocks. Fix: Settings > Info > change restore height (e.g. 0) to rescan.
  To do: Windows installer (installers/windows still Monero's), seed-template PDF, translations, signed releases.
