# Blok 12: stabilizacja wydania

## E1. Code Freeze

Od rozpoczęcia stabilizacji nie dodajemy nowych funkcji biznesowych. Zakres obejmuje naprawy, testy regresji i dokumentację. Gałąź poprawek: `fix/blok12-stabilization`. Gałąź wydania: `release/v1.0.0`.

Przed utworzeniem tagu wymagane są: przegląd zmian, zielony CI, wdrożenie oraz zielone testy API i E2E przeciwko Azure. Nie publikujemy tagu na podstawie samych testów lokalnych.

## E2. Audyt zgłoszeń

W dniu 29.11.2026 publiczne API GitHub pokazywało następujące otwarte zgłoszenia:

| Zgłoszenie | Tytuł | Czynność przed zamknięciem |
| --- | --- | --- |
| #1 | Szkielet frontendu React | Potwierdzić działający frontend; przenieść zadanie do Done i zamknąć. |
| #2 | Szkielet REST API | Dołączyć wynik testów API, przenieść do Done i zamknąć. |
| #3 | Model bazy danych | Potwierdzić schemat PostgreSQL i zapis/odczyt wizyty; przenieść do Done i zamknąć. |
| #4 | Konfiguracja Microsoft Azure i VNet | Dołączyć dowody konfiguracji sieci z poprzednich bloków; przenieść do Done i zamknąć. |
| #6 | Weryfikacja zakresu i diagramu | Porównać docs/architecture.md i diagram z wdrożeniem przed zamknięciem. |

Lista jest audytem, a nie potwierdzeniem zamknięcia zgłoszeń lub uporządkowania Projects. Te operacje wymagają zalogowanego dostępu do GitHub.

## E3. Naprawy

* Nazwy usługi i lekarza: przycinanie spacji, minimum 3 i maksimum 120 znaków w API.
* Data: odrzucanie nieistniejących dni. Godzina: zakres 00:00–23:59.
* Formularz: komunikat o zbyt długiej nazwie usługi.
* Operacje zapisu, usunięcia i rezerwacji: wspólna blokada podczas trwającego żądania.
* Awaria serwera, utrata sieci, niepoprawna odpowiedź i przekroczenie czasu: komunikaty dla użytkownika; zachowanie formularza po nieudanym zapisie.
* Długi tekst w karcie wizyty: zawijanie bez rozsuwania strony.

## E4. Testy

Z katalogu głównego repozytorium:

```powershell
npm.cmd ci --prefix backend
node --test backend/src/validators/appointmentValidator.test.js
npm.cmd ci --prefix frontend
npm.cmd ci --prefix tests
cd tests
npx.cmd playwright install chromium
npm.cmd run test:stabilization
```

Scenariusze stabilizacji korzystają z lokalnego frontendu i kontrolowanych odpowiedzi sieciowych Playwright. Sprawdzają UI dla HTTP 500, utraty sieci, powolnego zapisu, nieprawidłowej odpowiedzi oraz danych skrajnych. Nie są dowodem zatrzymania produkcyjnej bazy. Oddzielne testy API i E2E z bloku 11 nadal sprawdzają prawdziwe środowisko po wdrożeniu.

Zrzuty E4 i raport znajdują się w `tests/stabilization-results` i `tests/stabilization-report`. CI publikuje je w artefakcie `stabilization-evidence`.

## E5. Publikacja po weryfikacji

Po scaleniu zmian i zielonym przebiegu produkcyjnym pobrać aktualny main, przesunąć gałąź release na zatwierdzony commit i dopiero wtedy utworzyć tag:

```powershell
git fetch origin main
git switch release/v1.0.0
git merge --ff-only origin/main
git push -u origin release/v1.0.0
git tag -a v1.0.0-rc1 -m "Release Candidate po stabilizacji i testach"
git push origin v1.0.0-rc1
```

W GitHub Releases utworzyć prerelease dla tagu v1.0.0-rc1. Treść przygotowano w `docs/release-notes-v1.0.0-rc1.md`. Tagu nie utworzono automatycznie przed potwierdzeniem CI.

## Dowody do sprawozdania

E1: gałąź release i zasada Code Freeze. E2: uporządkowana tablica Projects. E3: PR napraw i zielone testy. E4: zrzuty walidacji, HTTP 500, offline i wolnego zapisu. E5: opublikowany prerelease z tagiem i opisem. Przy E1–E5 podać imienny wkład autora. Termin z instrukcji: 29.11.2026, 23:59.

## Wynik lokalnej weryfikacji 29.11.2026

* Testy walidatora API: 7 zaliczonych, 0 błędów.
* Testy przeglądarkowe stabilizacji: 7 passed (8.3s), kod zakończenia 0.
* Build frontendu: zakończony powodzeniem.
* Lint: bez błędów; ostrzeżenie dotyczące istniejącego wywołania aktualizacji stanu w efekcie React.
* Dowody z lokalnych testów UI: `docs/evidence/blok12/E4-*.png`.

Status produkcyjnego CI i wdrożenia należy uzupełnić po wysłaniu i scaleniu zmian. Lokalne wyniki nie oznaczają, że kod został już wdrożony do Azure.
