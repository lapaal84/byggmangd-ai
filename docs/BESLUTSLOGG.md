# Beslutslogg

Sammanställd 2026-12-12. Äldre exakta beslutsdatum saknas delvis. Nya ändringar ska läggas till med motiv och konsekvens.

| Etapp | Beslut och alternativ | Konsekvens |
|---|---|---|
| Grundkrav | Lokal analys på iPad för en person framför extern obligatorisk molnanalys | Låg kostnad och privata ritningar stannar på enheten. WebKit och minne begränsar arbetet. |
| 0.5.14 | Leverera PDF.js och JSZip lokalt, stäng av eval och XFA, bevara operatorformat | Kontrollera kompatibilitet vid nästa biblioteksversion. Undvik osäker äldre PDF.js. |
| Testmiljö | Användarens val B, separat kostnadsfri GitHub-organisation och Pages-origin framför sökväg under produktion | Egna nycklar, PDF-databas, manifest, orange ikon och service worker. Publicera bara driftfiler. |
| 0.5.14.1–2 | Läs arkiv filvis och återkoppla efter kontroll i stället för automatisk koppling enbart via namn | Mer kontroll vid avbrott och mindre risk att blanda projekt. |
| 0.5.15–.2 | Vyspecifik geometri och oberoende stöd framför första skalträff eller enkel majoritet | Särredovisa alternativa format, felkoppling, osäkerhet och konflikt. |
| 0.5.16 | Behåll referensmotorn och visa rekonstruktion som förslag | Jämför gamla och nya resultat utan att dubbelskriva väggregistret. |
| 0.5.16.1 | Begränsa aktiva dokument och öppna jämförelseblad sekventiellt. Spara kompakta träffar per underlag | Extra PDF-läsning kan ta tid. Återstart behöver inte göra om färdiga blad. Paus sker vid bladgräns. |
| 0.5.16.1 | Kontrollera version vid nätverksstart framför rensning av användardata | Styrd navigation kan stoppas om ingen aktuell version kan verifieras. Full offlinefunktion kommer senare. |
| 0.5.16.1 | Permanent projektminne i Git framför beroende av konversationshistorik | Dokumentation ingår i utvecklingsgrenen och följer nya grenar via arv. Ingen ändring av produktionens standardgren. |
| Nästa steg | Användaren kräver fysisk iPad-verifiering och uttryckligt godkännande före 0.5.17 | Vid kvarstående fel fortsätter korrigeringar inom 0.5.16-serien. |

## 0.5.16.2

Fysisk kontroll av 0.5.16.1 visade att samordning kunde köras men ingen öppning nådde väggarna. Tidigare krav på två måttsatta öppningar före fasadsökning gjorde den vägen otillgänglig. Separera observation, möjlig placering och godkänt avdrag. Råkonturer utan referens och fristående fasadträffar ska granskas innan de kan påverka registrerade mängder. Ny versionsbunden kontrolljournal hindrar återanvändning av äldre resultat. Fortsatt spärr för 0.5.17.
