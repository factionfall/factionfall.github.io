# Herotactics server

[Deutsch](#deutsch)

One program for a computer of yours. It delivers the game to every browser that asks, and keeps the games people play against each other.
No account, nothing to install, no data leaves your computer.

- **No time limit.** Every turn is saved at once. Stop the server, start it next week, and all games go on.
- **Several games at once.** The list shows where it is your turn, and in a battle a button leads to the next game that waits for you.
- **Friends need only a browser**, on a phone, tablet or computer.

## Start

Download the program from the [latest release](https://github.com/herotactics/herotactics.github.io/releases/latest):

| System | File | First start |
|---|---|---|
| macOS 12 or later | `herotactics-server-macos.tar.gz` | Double-click the archive, then the program. macOS stops it, because it is not signed by Apple. Go to System Settings → Privacy & Security and choose “Open Anyway” |
| Windows 10 or later | `herotactics-server-windows.exe` | Double-click. If SmartScreen appears: “More info” → “Run anyway” |
| Linux | `herotactics-server-linux.tar.gz`, Raspberry Pi with a 64-bit system: `-linux-arm64` | `tar -xzf herotactics-server-linux.tar.gz && ./herotactics-server` |

`SHA256SUMS.txt` in the release holds the checksums. Your browser opens the game. The window of the program shows the address for the others, such as `http://192.168.0.2:4180/`.
If the firewall asks, allow connections in private networks.

## Play

1. On the title screen choose **Play online**, then **New game**. Choose place and size, faction and army.
2. Send the link with **Invite**, or read out the code. Everybody on your server also sees games that look for an opponent.
3. Play. Leave whenever you like: the game is in your list.

Your browser is your ticket to your games. To go on elsewhere, choose **Go on on another device** in the list and open the link there. Also do
this before you clear the data of your browser, or when the address of the server changes: browsers remember you by address.

## Over the internet

The program speaks plain `http`, which is fine at home. Over the internet others could read along, so put encryption around it:

- **Easiest: a private network** such as Tailscale or WireGuard between you and your friends. Nothing else to set up, use the address the
  private network gives your computer.
- **With a domain name:** a proxy such as Caddy in front of it, `caddy reverse-proxy --from games.example.org --to localhost:4180`, and start the server with
  `-host https://games.example.org`. A tunnel (such as Cloudflare Tunnel) works in the same way.
- **With a certificate of your own:** `-cert cert.pem -key key.pem -host games.example.org`.

Add `-password` then: only those who know it can begin games or see open ones. Whoever has an invitation does not need it.
Without `-host` the server refuses names it does not know. That protects it from websites that try to reach into your home network.

## Options

| Option | Meaning |
|---|---|
| `-port 4180` | Port. Keep it, because browsers remember players by address and port |
| `-data <folder>` | Where the games are. Default: `herotactics-server` in the folder for settings of your system; the program shows it at the start |
| `-host <name>` | Name or whole address on the internet, several with commas |
| `-password <text>` | See above. Also as the environment variable `HEROTACTICS_PASSWORD`, so that others on the computer do not see it |
| `-cert`, `-key` | Files for https |
| `-games 1000` | How many games it keeps at most |
| `-open=false` | Do not open a browser, for a computer without a screen |

**Backup:** copy the data folder. Each game is one file.
**Update:** replace the program. Running games go on; if a rule has changed, from the last turn on.

## What to know about fairness

The server knows no rules. Both browsers check every command of the other side, so nobody can make a forbidden move. But each browser knows the whole battle: whoever
changes the program could work out the luck of the next hit. Play with people you trust.

---

## Deutsch

Ein Programm für einen Computer von dir. Es liefert das Spiel an jeden Browser, der danach fragt, und bewahrt die Partien auf, die ihr gegeneinander spielt.
Kein Konto, keine Installation, keine Daten verlassen deinen Computer.

- **Kein Zeitlimit.** Jeder Zug wird sofort gespeichert. Beende den Server, starte ihn nächste Woche, und alle Partien gehen weiter.
- **Mehrere Partien zugleich.** Die Liste zeigt, wo du dran bist, und im Kampf führt ein Knopf zur nächsten Partie, die auf dich wartet.
- **Deine Freunde brauchen nur einen Browser**, auf Telefon, Tablet oder Computer.

### Starten

Lade das Programm aus der [neuesten Version](https://github.com/herotactics/herotactics.github.io/releases/latest):

| System | Datei | Erster Start |
|---|---|---|
| macOS 12 oder neuer | `herotactics-server-macos.tar.gz` | Doppelklick auf das Archiv, dann auf das Programm. macOS hält es an, weil es nicht von Apple signiert ist. Wähle in Systemeinstellungen → Datenschutz & Sicherheit „Dennoch öffnen“ |
| Windows 10 oder neuer | `herotactics-server-windows.exe` | Doppelklick. Falls SmartScreen erscheint: „Weitere Informationen“ → „Trotzdem ausführen“ |
| Linux | `herotactics-server-linux.tar.gz`, Raspberry Pi mit 64-Bit-System: `-linux-arm64` | `tar -xzf herotactics-server-linux.tar.gz && ./herotactics-server` |

Dein Browser öffnet das Spiel. Im Fenster des Programms steht die Adresse für die anderen, etwa `http://192.168.0.2:4180/`.
Fragt die Firewall, erlaube Verbindungen in privaten Netzen.

### Spielen

1. Wähle auf der Startseite **Online spielen**, dann **Neue Partie**, dazu Ort, Größe, Volk und Armee.
2. Schick den Link mit **Einladen**, oder sag den Code an. Wer auf deinem Server ist, sieht auch Partien, die einen Gegner suchen.
3. Spielt. Geh, wann du magst: Die Partie steht in deiner Liste.

Dein Browser ist deine Eintrittskarte zu deinen Partien. Um woanders weiterzuspielen, wähle in der Liste **Auf einem anderen Gerät weiterspielen** und öffne dort den Link.
Mach das auch, bevor du die Daten deines Browsers löschst oder wenn sich die Adresse des Servers ändert: Browser merken sich dich je Adresse.

### Über das Internet

Das Programm spricht einfaches `http`. Zu Hause ist das in Ordnung, über das Internet könnten andere mitlesen. Also Verschlüsselung darum:

- **Am einfachsten: ein privates Netz** wie Tailscale oder WireGuard zwischen dir und deinen Freunden. Nehmt die Adresse, die dein Computer dort hat.
- **Mit eigener Domain:** ein Proxy wie Caddy davor, `caddy reverse-proxy --from games.example.org --to localhost:4180`, und den Server mit
  `-host https://games.example.org` starten. Ein Tunnel (etwa Cloudflare Tunnel) geht genauso.
- **Mit eigenem Zertifikat:** `-cert cert.pem -key key.pem -host games.example.org`.

Nimm dann auch `-password`: Nur wer es kennt, kann Partien beginnen oder offene sehen. Wer eine Einladung hat, braucht es nicht.

Alle Optionen stehen oben in der englischen Tabelle. **Sichern:** den Datenordner kopieren. **Aktualisieren:** das Programm ersetzen, laufende Partien gehen weiter.
Spielt mit Leuten, denen ihr vertraut: Verbotene Züge verhindern beide Browser, aber wer das Programm verändert, könnte das Glück des nächsten Treffers ausrechnen.
