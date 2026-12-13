# Vasúti Forgalomirányító Szimulátor — WEBPROG Beadandó

## Hallgatói Adatok
* **Név:** Szalai Enikő
* **Neptun kód:** BX8WE0
* **Szak / Képzés:** Programtervező informatikus BSc (ELTE IK)
* **Bemutató videó linkje (OneDrive):** KITÖLTENDŐ – új full-stack bemutató
* **A futtatható program linkje (Vercel, Netlify, Firebase, stb.):** 
---

## Hallgatói Nyilatkozat és AI Használat
A hallgatói nyilatkozatot a végleges, önállóan ellenőrzött változathoz kell kitölteni. Nem másoltam és nem vettem át harmadik féltől származó kész kódrészleteket jogosulatlanul. Tudomásul veszem az ELTE HKR 377/A. § szerinti szabályzatot: a nem megengedett segítség igénybevétele vagy a másolat készítése fegyelmi eljárást és a tárgy automatikus elutasítását vonja maga után.

### AI Eszközök Használata (Jelöld a megfelelőt):
* [ ] A feladatot teljesen önállóan, AI segítség nélkül készítettem el.
* [X] Használtam mesterséges intelligenciát (pl. ChatGPT, GitHub Copilot) tanácsadóként.
  * *Részletezés:* A program írása során kisebb elakadásokban segített.

Tudomásul veszem, hogy a személyes szóbeli kódvédésen a kód minden egyes sorát önállóan, segédeszköz nélkül meg kell tudnom magyarázni.

---

## Full-stack futtatás
PHP 8.5 ajánlott. A projekt gyökerében: `php -S localhost:8000`, majd http://localhost:8000. Élesben állítsd a RAIL_DATA_DIR környezeti változót tartós, PHP által írható, weben nem elérhető könyvtárra. Alapértelmezésben ideiglenes rendszerkönyvtárat használ, amely törlődhet. HTTPS kötelező élesben.

Az api/common.php kezeli a munkamenetet, CSRF-t, JSON válaszokat és zárolt fájltárolást. A hat végpont a fiókokat, ranglistát és mentést kezeli. A state.js és render.js változatlan. A ranglista kliens által jelentett eredményt fogad, nem csalásbiztos; a szerver az alapmezőket ellenőrzi, a részletes pályatopológiai mentésellenőrzés a kliensen történik. A helyi tartalék fiókonként külön kulcsot használ, a szervermentés elsőbbséget élvez.

## Ellenőrzendő leadás előtt
- [x] PHP 8.5 és HTTPS tárhelyen teljes próba
- [x] Két külön fiók, mentés, betöltés, ranglista, kijelentkezés
- [x] Új narrált videó és működő URL
