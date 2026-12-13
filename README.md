# Breakout

3. projekt - jednostavna verzija igre Breakout napravljena u HTML5 Canvasu i JavaScriptu, bez biblioteka.

Github: https://github.com/purlic2801-stack/breakout-lab3
Render: https://breakout-lab2.onrender.com

## I. dio - igra

### Implementirane funkcionalnosti

- Canvas 960x600 px fiksne veličine (ne mijenja se s prozorom), crna pozadina i bijeli rub od 5 px
- odmah nakon učitavanja na sredini piše "BREAKOUT" (bijelo, bold, Verdana 36 px), a 10 px ispod "Press SPACE to begin" (bijelo, bold i italic, 18 px)
- igra počinje pritiskom na razmaknicu
- 50 cigli u 5 redova i 10 stupaca, veličine 60x20 px, razmak 30 px vodoravno i 15 px okomito, boje redova prema zadanim RGB vrijednostima
- palica 100x15 px, svijetlo siva, pomiče se strelicama lijevo i desno
- loptica je bijeli kvadrat 10x10 px, kreće sa sredine palice slučajno gore-lijevo ili gore-desno pod 45°
- broj cigli i početna brzina loptice su konstante `BRICK_COUNT` i `BALL_SPEED`
- loptica se kreće konstantnom brzinom, a brzina se mijenja (povećava) kad loptica udari u kut cigle; smjer se mijenja kod udara u palicu, cigle i rubove
- cigle, palica i loptica crtaju se u Canvasu (bez slika) i imaju 3D efekt (sjena i svjetliji/tamniji rubovi)
- u svakom koraku animacije provjeravaju se sudari s ciglama, palicom i rubovima; pogođena cigla nestaje i donosi 1 bod
- kad loptica izađe kroz donji rub ispisuje se "GAME OVER" (žuto, bold, 40 px, na sredini), a kad se razbiju sve cigle "YOU WIN!"
- trenutni bodovi su gore lijevo (20 px od lijevog i gornjeg ruba), a najbolji rezultat gore desno (100 px od desnog i 20 px od gornjeg ruba)
- najbolji rezultat se sprema u local storage
- jedna HTML stranica, jedna CSS i jedna JS datoteka, kod je komentiran

### Neimplementirane funkcionalnosti

Nema, sve obavezno je napravljeno.

### Napomene

Zvukovi (opcionalno) nisu napravljeni. Za novu igru treba osvježiti stranicu (F5).

### Pokretanje i testiranje

Otvoriti link igre (ili lokalno `index.html`), pritisnuti SPACE i pomicati palicu strelicama. Za GAME OVER pustiti lopticu da padne, a za pobjedu razbiti sve cigle. Nakon F5 najbolji rezultat ostaje spremljen (vidi se i u F12 -> Application -> Local storage, ključ `breakoutHighScore`).

## II. dio - HTTP/2

U mapi `http2` su `nginx.conf`, `http2.har`, `no_http2.har`, `http2.jpg` i `no_http2.jpg`.

### Što je napravljeno

- nginx za Windows raspakiran u `C:\nginx`
- napravljen vlastiti certifikat s OpenSSL-om (u Git Bashu): `MSYS_NO_PATHCONV=1 openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout localhost.key -out localhost.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost"`
- u `nginx.conf` dodan HTTPS poslužitelj na portu 443 s tim certifikatom i uključen HTTP/2 (`http2 on;`), a port 80 preusmjerava na HTTPS
- podrška za HTTP/2 potvrđena s `nginx -V` (ima `--with-http_v2_module`) i u kartici Network gdje stupac Protocol pokazuje `h2`
- igra je kopirana u `html/lab3` i otvorena na https://localhost/lab3/
- mjerenje u Edgeu (Network, Keep log i Disable cache, Ctrl+F5), jednom s `http2 on;` i jednom s `http2 off;`

### Rezultati

- HTTP/2: protokol h2, preneseno 15.5 kB, DOMContentLoaded 36 ms, Load 37 ms, Finish 26 ms
- HTTP/1.1: protokol http/1.1, preneseno 15.9 kB, DOMContentLoaded 33 ms, Load 33 ms, Finish 25 ms

U oba slučaja sve 3 datoteke idu kroz istu vezu (isti Connection ID).

### Napomene

Sve je uspješno napravljeno. Preglednik uz adresu piše "Nije sigurno" jer je certifikat self-signed, ali veza je HTTPS. Server push se ne može pokazati jer ga je nginx izbacio u verziji 1.25.1, a Chrome i Edge u verziji 106. U novijem nginxu HTTP/2 se uključuje s `http2 on;`, a stari zapis `listen 443 ssl http2;` je zastario.

### Odgovori na pitanja

**Koja je druga ključna prednost HTTP/2 i kako se može demonstrirati?**

Multipleksiranje. Kod HTTP/2 se više zahtjeva i odgovora šalje istovremeno kroz jednu TCP vezu (podijeljeni su u binarne okvire s ID-om toka), a kod HTTP/1.1 kroz jednu vezu ide zahtjev po zahtjev, pa preglednik otvara do 6 veza i ostali zahtjevi čekaju u redu.

To se najbolje vidi na stranici s puno malih datoteka (npr. slika izrezana na 100+ dijelova, kao na http2demo.io). Stranicu treba učitati s `http2 on;` i `http2 off;`, uz Disable cache i throttling (npr. Fast 4G), te uključiti stupce Protocol i Connection ID. Kod HTTP/1.1 waterfall izgleda kao stepenice i ima najviše 6 različitih Connection ID-ova, a kod HTTP/2 sve ide kroz istu vezu skoro istovremeno i stranica se učita puno brže.

**Zašto ste dobili ovakve rezultate?**

Vremena su skoro ista, HTTP/1.1 je čak bio brži za par ms, što je normalno odstupanje između mjerenja. Igra ima samo 3 male datoteke (oko 15 kB), a poslužitelj je na localhostu, pa nema latencije i multipleksiranje nema što ubrzati. Kod HTTP/1.1 su se datoteke prenijele jedna za drugom kroz istu vezu, ali skoro trenutno. Prednosti HTTP/2 vide se tek kod puno datoteka i sporije mreže.

Osim oznake h2 / http/1.1, vidljiva razlika je količina podataka: HTTP/2 je prenio 15.5 kB, a HTTP/1.1 15.9 kB. To je zbog kompresije zaglavlja (HPACK). Kod HTTP/2 je svaki odgovor oko 110 B manji jer se zaglavlja šalju binarno i komprimirano, a kod HTTP/1.1 kao običan tekst.
