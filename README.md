# VetBook Cloud

[![CI/CD](https://github.com/Domin-owski/vetbook-cloud/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Domin-owski/vetbook-cloud/actions/workflows/ci.yml)
[![Azure Live](https://img.shields.io/badge/Azure-Live-0078D4)](https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net/)
[Wydanie v1.0.0-rc1](https://github.com/Domin-owski/vetbook-cloud/releases/tag/v1.0.0-rc1)

VetBook Cloud to aplikacja do przeglądania i rezerwowania wizyt weterynaryjnych. Użytkownik może wybrać dzień w kalendarzu, sprawdzić wolne terminy oraz zarezerwować wizytę. Aplikacja umożliwia również dodawanie, edytowanie i usuwanie terminów.

Repozytorium projektu: [github.com/Domin-owski/vetbook-cloud](https://github.com/Domin-owski/vetbook-cloud)

Aplikacja: [VetBook Cloud](https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net/)

## Autor i role

| Autor | Numer albumu | Zakres odpowiedzialności |
|---|---|---|
| Dominik Janowski | 61698 | Koordynacja projektu (PM), frontend, REST API, baza danych, konfiguracja Azure, CI/CD, testy i dokumentacja |

## Funkcje aplikacji

- kalendarz wizyt z oznaczeniem wolnych i zajętych dni,
- pobieranie terminów z REST API,
- dodawanie nowych wizyt,
- edytowanie istniejących terminów,
- rezerwowanie wizyt,
- usuwanie wizyt,
- wybór lekarza z listy,
- walidacja formularza,
- komunikaty ładowania, błędów i powodzenia operacji,
- przechowywanie danych w PostgreSQL.

## Stos technologiczny

- Frontend: React + Vite,
- Backend: Node.js + Express,
- Baza danych: PostgreSQL,
- Hosting: Azure App Service na Linux,
- Sieć: Azure Virtual Network,
- Zabezpieczenia sieciowe: Network Security Groups i App Service Access Restrictions,
- Infrastructure as Code: Terraform,
- CI/CD: GitHub Actions,
- Monitoring: Azure Monitor i Log Analytics,
- Komunikacja: REST API i JSON.

## Architektura

Projekt wykorzystuje architekturę trójwarstwową:

1. Warstwa prezentacji: aplikacja React/Vite.
2. Warstwa aplikacji: REST API Node.js/Express.
3. Warstwa danych: PostgreSQL.

W środowisku Azure przygotowano sieć `vnet-vetbook` o zakresie `10.0.0.0/16`:

| Podsieć | Zakres | Przeznaczenie |
|---|---|---|
| snet-web | 10.0.1.0/24 | Integracja sieciowa frontendu |
| snet-app | 10.0.2.0/24 | Integracja sieciowa backendu |
| snet-db | 10.0.3.0/24 | PostgreSQL |

```mermaid
flowchart TD
  U["Przeglądarka użytkownika"] -->|"HTTPS 443"| W["Azure App Service: frontend React i proxy Node.js"]
  W -->|"HTTPS 443: /api i /health"| A["Azure App Service: REST API Express"]
  R["Access Restrictions API"] -. "Ograniczenie ruchu przychodzącego" .-> A
  subgraph V["vnet-vetbook 10.0.0.0/16"]
    SW["snet-web 10.0.1.0/24: integracja frontendu"]
    SA["snet-app 10.0.2.0/24: integracja API"]
    D[("snet-db 10.0.3.0/24: PostgreSQL Flexible Server")]
    SA -->|"TCP 5432, TLS; nsg-db"| D
  end
  W -. "Integracja ruchu wychodzącego" .-> SW
  A --> SA
  W -. "Logi HTTP i konsoli" .-> L["Log Analytics: law-vetbook-61698"]
  A -. "Logi HTTP i konsoli" .-> L
  D -. "Logi PostgreSQL" .-> L
  G["GitHub Actions: OIDC, testy i wdrożenie"] -.-> W
  G -.-> A
```

App Service jest usługą PaaS. Integracja VNet dotyczy ruchu wychodzącego i sama nie tworzy prywatnego punktu wejścia do API. Dostęp przychodzący API ograniczają Access Restrictions. Baza korzysta z prywatnego dostępu i prywatnego DNS. Projekt nie używa osobnego AWS ALB ani CloudWatch.

Szczegółowy opis znajduje się w pliku [docs/architecture.md](docs/architecture.md).

Frontend działa w App Service `vetbook-web-61698`, a backend w `vetbook-api-61698`. Obie aplikacje korzystają ze wspólnego planu `ASP-rgvetbookcloud-9dc0`.

Serwer Node.js frontendu udostępnia zbudowaną aplikację i przekazuje żądania `/api/` do backendu. Przeglądarka komunikuje się z API przez domenę frontendu.

Backend łączy się z PostgreSQL przez integrację VNet z podsiecią `snet-app`. Baza jest dostępna prywatnie w `snet-db`.

Dostęp przychodzący do API jest ograniczony przez App Service Access Restrictions. Bezpośrednie żądanie z niedozwolonego źródła otrzymuje HTTP 403, natomiast frontend może przekazywać żądania do backendu.

Grupa `nsg-db` dopuszcza połączenia TCP na port 5432 z podsieci `10.0.2.0/24` i blokuje pozostały ruch z VirtualNetwork.

## Zmiana dostawcy chmury

Pierwotnie projekt zakładał wykorzystanie AWS. Dostawca został zmieniony na Microsoft Azure ze względu na dostępność subskrypcji Azure for Students.

Zachowano architekturę trójwarstwową, a usługi AWS zastąpiono ich odpowiednikami w Azure:

- AWS VPC zastąpiono Azure Virtual Network,
- AWS IAM zastąpiono Microsoft Entra ID i Azure RBAC,
- Security Groups zastąpiono Network Security Groups,
- Amazon RDS zastąpiono Azure Database for PostgreSQL.

Serwer `psql-vetbook-61698` działa jako Azure Database for PostgreSQL Flexible Server z prywatnym dostępem przez podsieć `snet-db`.

Kod aplikacji korzysta ze zmiennej `DATABASE_URL`, dzięki czemu parametry połączenia można zmieniać bez modyfikowania kodu źródłowego.

## Endpointy REST API

| Metoda | Endpoint | Parametry / treść | Sukces | Błędy |
|---|---|---|---|---|
| GET | `/health` | Brak | 200: status UP i database UP | 500: baza niedostępna |
| GET | `/api/appointments` | Brak; bez paginacji | 200: tablica wizyt | 500 |
| GET | `/api/appointments/:id` | id: dodatnia liczba całkowita istniejącej wizyty | 200: obiekt wizyty | 404: brak wizyty; 500 |
| POST | `/api/appointments` | JSON: date, time, doctor, service, available | 201: utworzona wizyta z id | 400: walidacja; 413: zbyt duży JSON; 500 |
| PATCH | `/api/appointments/:id` | id; JSON z co najmniej jednym polem wizyty | 200: zaktualizowana wizyta | 400, 404, 413, 500 |
| DELETE | `/api/appointments/:id` | id; bez treści | 200: message i appointment | 404, 500 |

### Autoryzacja i format żądań

Wersja demonstracyjna nie implementuje logowania, tokenów Bearer ani ról użytkowników. Endpointy nie wymagają nagłówka Authorization. Ograniczenia sieciowe App Service chronią bezpośredni adres API, ale nie zastępują autoryzacji użytkowników: operacje są dostępne przez publiczne proxy frontendu.

Dla POST i PATCH wymagany jest `Content-Type: application/json`. Odpowiedzi API mają format JSON. Parametr `id` powinien być dodatnią liczbą całkowitą; obecna implementacja nie ma oddzielnej walidacji tego parametru i nieprawidłowy format może zwrócić 500. Nieznana ścieżka API zwraca 404. Proxy frontendu może zwrócić 502 przy błędzie połączenia, 413 dla treści powyżej 1 MiB i 405 dla niedozwolonej metody na /health.

| Pole | Typ | Reguła |
|---|---|---|
| date | string | RRRR-MM-DD, rzeczywista data |
| time | string | GG:MM, zakres 00:00–23:59 |
| doctor | string | 3–120 znaków po przycięciu spacji |
| service | string | 3–120 znaków po przycięciu spacji |
| available | boolean | true lub false; rezerwacja ustawia false |
| id | number | Nadawany przez bazę, występuje w odpowiedzi |

POST wymaga wszystkich pięciu pól wejściowych. PATCH przyjmuje ich podzbiór. Błąd walidacji zwraca `{ "error": "Nieprawidłowe dane", "details": [{ "field": "service", "message": "..." }] }`.

Przykładowe dane wizyty:

```json
{
  "date": "2026-11-19",
  "time": "10:00",
  "doctor": "lek. wet. Anna Kowalska",
  "service": "Badanie kontrolne",
  "available": true
}
```

### Kontrola stanu aplikacji

Endpoint `/health` wykonuje połączenie z PostgreSQL i zapytanie `SELECT 1`.

Przy poprawnym połączeniu zwraca HTTP 200 oraz pola:

```json
{
  "status": "UP",
  "service": "VetBook API",
  "database": "UP"
}
```

Udana odpowiedź zawiera także `checkedAt` i `durationMs`; odpowiedź DOWN zawiera `checkedAt`, bez `durationMs`.

Przy nieudanym sprawdzeniu bazy zwraca HTTP 500, `status: DOWN` i `database: DOWN`.

Frontend przekazuje żądanie `/health` do backendu. Publiczny adres kontroli:

https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net/health

W obu App Services włączono Azure Health Check ze ścieżką `/health`.

## Uruchomienie lokalne

### Wymagania

- Node.js 22, zgodnie z konfiguracją CI,
- npm,
- PostgreSQL,
- Git.

### Pobranie projektu i konfiguracja

W PowerShell:

```powershell
git clone https://github.com/Domin-owski/vetbook-cloud.git
cd vetbook-cloud
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

### Baza danych

Utwórz bazę (jednorazowo), a następnie wczytaj schemat i przykładowe wizyty. psql i createdb muszą być dostępne w PATH. Polecenia poproszą o hasło lokalnego administratora PostgreSQL:

```powershell
createdb -h localhost -U postgres vetbook
psql -h localhost -U postgres -d vetbook -f backend/sql/init.sql
```

Skrypt tworzy tabelę `appointments` i dodaje przykładowe terminy.

### Backend

Przejdź do katalogu backendu:

```powershell
cd backend
npm ci
```

W skopiowanym pliku `backend/.env` ustaw dane użytkownika lokalnej bazy (np. postgres, zgodnie z poleceniami powyżej):

```env
PORT=3000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/vetbook
```

Uruchom API:

```powershell
npm run dev
```

Backend będzie dostępny pod adresem:

`http://localhost:3000`

Kontrola połączenia z bazą:

`http://localhost:3000/health`

### Frontend

W drugim terminalu przejdź do katalogu frontendu:

```powershell
cd frontend
npm ci
```

Utwórz plik `.env`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

Uruchom aplikację:

```powershell
npm run dev
```

Frontend będzie dostępny pod adresem:

`http://localhost:5173`

### Zmienne środowiskowe

| Zmienna | Gdzie | Znaczenie |
|---|---|---|
| PORT | backend/.env | Port API, lokalnie 3000 |
| DATABASE_URL | backend/.env lub ustawienia Azure API | Połączenie PostgreSQL; sekret, nie trafia do frontendu |
| VITE_API_BASE_URL | frontend/.env lub krok build | Lokalnie http://localhost:3000/api; produkcyjnie /api. Publiczna wartość wbudowana w JS |
| API_ORIGIN | środowisko procesu frontend/server.mjs | Adres backendu dla proxy; lokalnie http://127.0.0.1:3000 |
| PORT | środowisko procesu frontend/server.mjs | Port serwera statycznego i proxy, domyślnie 8080 |
| LIVE_APP_URL | środowisko testów | Adres frontendowego proxy dla testów API i E2E |

Backend odczytuje .env z katalogu backend. Vite odczytuje frontend/.env. Serwer frontend/server.mjs nie ładuje .env samodzielnie: API_ORIGIN i PORT ustaw w powłoce lub Azure App Settings. Szablon główny .env.example jest spisem ustawień, a nie automatycznie ładowanym plikiem dla obu aplikacji.

## Wdrożenie i CI/CD

Workflow znajduje się w `.github/workflows/ci.yml`.

Proces obejmuje:

1. Skanowanie sekretów przy użyciu Gitleaks.
2. Skanowanie podatności przy użyciu Trivy.
3. Budowanie frontendu, sprawdzanie składni backendu, 7 testów walidatora oraz 7 lokalnych testów stabilizacji UI.
4. Testy HTTP z tymczasową bazą PostgreSQL.
5. Wdrożenie backendu i frontendu do Azure po zmianach w gałęzi `main`.
6. Testy API i Playwright E2E po wdrożeniu obu aplikacji oraz zapis raportów.

Testy sprawdzają:

- odpowiedź HTTP 200 i status `UP` przy dostępnej bazie,
- odpowiedź HTTP 500 i status `DOWN` przy niedostępnej bazie,
- przekazywanie health check przez frontend,
- udostępnianie strony głównej,
- przekazywanie odpowiedzi HTTP 404 z backendu.

Test niedostępności bazy odbywa się w GitHub Actions i nie zmienia bazy produkcyjnej.

Logowanie do Azure wykorzystuje OIDC oraz tożsamość `id-vetbook-github`.

GitHub Actions korzysta z sekretów:

- `AZURE_CLIENT_ID`,
- `AZURE_TENANT_ID`,
- `AZURE_SUBSCRIPTION_ID`.

Frontend jest budowany z ustawieniem:

```env
VITE_API_BASE_URL=/api
```

Do katalogu wynikowego `dist` kopiowany jest również `server.mjs`.

Polecenie startowe backendu:

```text
node src/server.js
```

Polecenie startowe frontendu:

```text
node /home/site/wwwroot/server.mjs
```

Adres docelowego API dla serwera frontendu można określić przez zmienną `API_ORIGIN`.

## Monitoring i logowanie

Wspólny workspace Log Analytics ma nazwę `law-vetbook-61698`.

Ustawienia diagnostyczne wysyłają do niego:

- logi HTTP i konsoli backendu,
- logi HTTP i konsoli frontendu,
- logi serwera PostgreSQL.

Backend zapisuje zdarzenia HTTP w formacie JSON. Wpis zawiera czas zdarzenia, nazwę usługi, metodę, ścieżkę, kod odpowiedzi i czas obsługi w milisekundach.

Logi aplikacji można odczytać zapytaniem:

```kusto
AppServiceConsoleLogs
| where TimeGenerated > ago(24h)
| where _ResourceId contains "vetbook-api-61698"
| project TimeGenerated, ResultDescription
| order by TimeGenerated desc
| take 50
```

Logi PostgreSQL:

```kusto
PGSQLServerLogs
| where TimeGenerated > ago(24h)
| where LogicalServerName =~ "psql-vetbook-61698"
| order by TimeGenerated desc
| take 50
```

Dashboard `VetBook Monitoring` prezentuje wykorzystanie CPU i pamięci planu App Service, średni czas obsługi żądań API oraz liczbę odpowiedzi HTTP.

Metryki CPU i pamięci dotyczą wspólnego planu frontendu i backendu. Czas obsługi API jest obliczany na podstawie pola `durationMs` w logach backendu i nie obejmuje pełnego czasu komunikacji z przeglądarką.

## Kontrola kosztów

Dla grupy zasobów `rg-vetbook-cloud` skonfigurowano budżet `budget-vetbook-monthly`.

Budżet wynosi 10 EUR i odnawia się co miesiąc. Powiadomienia e-mail dotyczą rzeczywistych kosztów przy progach 50%, 80% i 100%.

Budżet nie zatrzymuje automatycznie zasobów po przekroczeniu kwoty.

## Walidacja i obsługa błędów

Formularz sprawdza:

- obecność daty,
- obecność godziny,
- wybór lekarza,
- nazwę usługi o długości 3–120 znaków po przycięciu spacji.

API dodatkowo waliduje otrzymane dane i zwraca odpowiednie kody błędów, między innymi `400` oraz `404`. Frontend pokazuje komunikaty o ładowaniu, błędach połączenia i prawidłowym wykonaniu operacji.

Błędy wewnętrzne API zwracają HTTP 500 bez ujawniania szczegółów połączenia z bazą. Błąd komunikacji serwera frontendu z API zwraca HTTP 502.

## Bezpieczeństwo konfiguracji

Dane dostępowe są przekazywane przez zmienne środowiskowe. Pliki `.env` nie są zapisywane w repozytorium. Repozytorium zawiera wyłącznie pliki `.env.example` bez prawdziwych haseł.

Frontend jest dostępny przez HTTPS, a żądania HTTP są przekierowywane do HTTPS.

Baza PostgreSQL korzysta z dostępu prywatnego. Ograniczenia wejścia do API są realizowane przez App Service Access Restrictions.

Logi żądań backendu nie zapisują treści formularzy, nagłówków autoryzacji ani wartości `DATABASE_URL`.

## Testy integracyjne i E2E

Testy znajdują się w katalogu `tests`. Playwright sprawdza zarówno REST API,
jak i formularz w prawdziwej przeglądarce Chromium. Testy nie zastępują odpowiedzi
API atrapami. Korzystają z wdrożonej aplikacji i jej bazy PostgreSQL. Oddzielny zestaw test:stabilization używa lokalnego frontendu i kontrolowanych odpowiedzi sieciowych.

### Uruchomienie z komputera przeciwko aplikacji w Azure

Wymagane: Node.js 22 lub nowszy oraz npm. W PowerShell, z głównego folderu repozytorium:

```powershell
cd tests
npm ci
npx playwright install chromium
$env:LIVE_APP_URL="https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net"
npm run test:api
npm run test:e2e
```

Oba zestawy w jednym przebiegu:

```powershell
npm test
npm run report
```

`LIVE_APP_URL` to adres strony głównej frontendu, bez `/api` i `/health`.
Dzięki proxy frontendu testy nie wymagają publicznego otwarcia backendu.
Przy używaniu firmowego proxy można opcjonalnie ustawić `TEST_PROXY`.

### Uruchomienie przeciwko środowisku lokalnemu

Przygotuj PostgreSQL i backend zgodnie z sekcją „Uruchomienie lokalne”.
Następnie w drugim terminalu, z głównego folderu repozytorium:

```powershell
cd frontend
npm ci
$env:VITE_API_BASE_URL="/api"
npm run build
Copy-Item server.mjs dist/server.mjs
$env:API_ORIGIN="http://127.0.0.1:3000"
$env:PORT="8080"
node dist/server.mjs
```

W trzecim terminalu:

```powershell
cd tests
npm ci
npx playwright install chromium
$env:LIVE_APP_URL="http://127.0.0.1:8080"
npm test
```

### Zakres weryfikacji

| Zestaw | Sprawdzane zachowanie |
|---|---|
| API: health | HTTP 200, format JSON, status UP aplikacji i bazy |
| API: lista | HTTP 200, tablica i typy pól każdej wizyty |
| API: cykl wizyty | POST 201, ponowny odczyt danych, PATCH rezerwacji, DELETE i późniejsze 404 |
| API: walidacja | Niepełne dane zwracają 400 i szczegóły błędów |
| API: nieznana ścieżka | HTTP 404 i odpowiedź JSON |
| E2E: formularz | Wypełnienie pól, zapis przez UI, widoczność wizyty i jej obecność po odświeżeniu |

Każdy test tworzy własną nazwę `TEST-API-...` albo `TEST-E2E-...` z UUID.
Sekcja `finally` usuwa wyłącznie rekordy z dokładnie tą nazwą, także przy nieudanej
asercji. Testy nie usuwają istniejących wizyt użytkowników. Nagłe przerwanie procesu
lub niedostępność API może uniemożliwić sprzątanie. Nie uruchamiaj wtedy masowego
usuwania danych; sprawdź nazwę konkretnej wizyty testowej w raporcie.

### GitHub Actions i raporty

Po pomyślnym wdrożeniu backendu **i** frontendu workflow `ci.yml` wywołuje
`.github/workflows/tests.yml`. Testy działają w trybie headless. Opcjonalna zmienna
repozytorium `LIVE_APP_URL` pozwala zmienić adres docelowy; domyślnie używany jest
adres VetBook w Azure.

Workflow **VetBook API and E2E** można też uruchomić ręcznie przez
**Actions → VetBook API and E2E → Run workflow**. Zostaw `force_failure` wyłączone
dla zwykłego uruchomienia.

Wynik `6 passed` i kod wyjścia 0 oznaczają przejście pięciu testów API i jednego
scenariusza E2E. Nieudana asercja powoduje niezerowy kod wyjścia i czerwony krok CI.
Testy uruchamiane po wdrożeniu nie wykonują automatycznego rollbacku.

Artefakt `test-reports-...` zawiera raport HTML, JUnit i wyniki testów.
W udanym teście E2E zapisuje się także `E2E-wizyta-po-odswiezeniu.png`.
Przy błędzie testu przeglądarkowego Playwright zachowuje screenshot, film WebM
oraz `trace.zip`; krok z `if: failure()` przesyła je jako `failure-evidence-...`.
Błąd instalacji zależności lub test wyłącznie API może nie mieć filmu ani zdjęcia.
Artefakty są przechowywane przez 14 dni.

Lokalny raport otwiera `npm run report`. Po pobraniu artefaktu z GitHuba
rozpakuj go i otwórz raport poleceniem:

```powershell
npx playwright show-report "C:\sciezka\do\playwright-report"
```

Do sprawdzenia zapisu materiałów z błędu uruchom workflow ręcznie z
`force_failure=true`. Ten przebieg celowo kończy scenariusz E2E nieudaną asercją,
po zapisaniu i odczytaniu własnej wizyty. Nie wyłącza aplikacji ani bazy danych.
Po pobraniu materiałów uruchom workflow ponownie z `force_failure=false`.

## Stabilizacja wydania (blok 12)

W fazie Code Freeze zakres nie obejmuje nowych funkcji biznesowych. Opis napraw, testów i procedury wydania znajduje się w [docs/blok12-stabilizacja.md](docs/blok12-stabilizacja.md). Testy walidatora uruchamia polecenie `node --test backend/src/validators/appointmentValidator.test.js`, a testy warunków skrajnych UI: `npm run test:stabilization` w katalogu `tests`. Testy UI wykorzystują kontrolowane odpowiedzi sieciowe na lokalnym frontendzie. Dotychczasowe testy API i E2E nadal weryfikują wdrożoną aplikację.


Kontrola repozytorium z 04.12.2026 (Gitleaks 8.24.2): skan aktualnych plików nie wykrył sekretów. Skan pełnej pobranej historii (`git --log-opts="--all"`) zgłosił jeden sztuczny znacznik testowy reguły `vetbook-demo-secret`, w pliku `docs/blok07-ci-test.txt`, commit `130264ce4cb7bdf806dd394b3dd3fbc8dcfe095e`. Znacznik służył sprawdzeniu blokady CI i nie jest poświadczeniem usługi. Historia pozostaje zachowana. Wynik automatycznego skanu nie stanowi gwarancji wykrycia każdego rodzaju sekretu.

## Znane ograniczenia

Wersja demonstracyjna nie posiada autoryzacji użytkowników ani zapisu offline. Po przekroczeniu czasu oczekiwania odśwież listę przed ponowieniem zapisu. Klient PostgreSQL dla połączeń zdalnych używa TLS z rejectUnauthorized=false; oznacza to brak weryfikacji certyfikatu serwera i wymaga poprawy przed zastosowaniem poza demonstracją. Terraform opisuje tylko zasoby obecne w jego plikach; nie należy zakładać, że odtworzy wszystkie ręczne ustawienia portalu Azure.
