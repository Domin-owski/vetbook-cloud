# VetBook Cloud

Aplikacja do przeglądania i rezerwowania wizyt weterynaryjnych. Użytkownik może wybrać dzień w kalendarzu, sprawdzić dostępne terminy oraz zarezerwować wizytę. Aplikacja umożliwia również dodawanie, edytowanie i usuwanie terminów.

## Autor

Dominik Janowski  
Numer albumu: 61698  
GitHub: [Domin-owski](https://github.com/Domin-owski)

## Adresy projektu

- Repozytorium: https://github.com/Domin-owski/vetbook-cloud
- Aplikacja: https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net/
- API przez frontend: https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net/api/appointments

Po zastosowaniu ograniczeń dostępu backend będzie dostępny dla serwera frontendu, a bezpośrednie wywołanie jego publicznego adresu z komputera użytkownika powinno zwracać HTTP 403.

## Funkcje

- Kalendarz z oznaczeniem dostępnych terminów.
- Pobieranie wizyt z bazy danych przez REST API.
- Dodawanie terminów.
- Edytowanie wizyt.
- Rezerwowanie dostępnych terminów.
- Usuwanie wizyt.
- Wybór lekarza.
- Walidacja danych formularza.
- Komunikaty ładowania i błędów.

## Technologie

| Element | Technologia |
|---|---|
| Frontend | React, Vite |
| Serwer frontendu | Node.js, plik `frontend/server.mjs` |
| Backend | Node.js, Express |
| Baza danych | PostgreSQL |
| Hosting | Azure App Service na Linux |
| Sieć | Azure Virtual Network |
| Kontrola ruchu | Network Security Groups, App Service Access Restrictions |
| Automatyzacja wdrożeń | GitHub Actions |
| Logowanie procesu wdrożenia | OpenID Connect i Azure Managed Identity |
| Skanowanie sekretów | Gitleaks |
| Skanowanie podatności | Trivy |
| Opis części infrastruktury | Terraform |

## Architektura

Projekt składa się z trzech warstw:

1. Web: interfejs React oraz serwer Node.js udostępniający pliki frontendu i przekazujący żądania do API.
2. App: REST API obsługujące wizyty i komunikację z bazą danych.
3. DB: prywatna baza PostgreSQL.

Przeglądarka wysyła żądania pod `/api/appointments` na domenie frontendu. Serwer frontendu przekazuje je do backendu przez HTTPS. Backend wykonuje operacje w PostgreSQL.

Dzięki temu przeglądarka nie musi bezpośrednio wywoływać domeny backendu.

### Zasoby Azure

| Zasób | Nazwa |
|---|---|
| Subskrypcja | Azure for Students |
| Grupa zasobów | `rg-vetbook-cloud` |
| Frontend | `vetbook-web-61698` |
| Backend | `vetbook-api-61698` |
| App Service Plan | `ASP-rgvetbookcloud-9dc0` |
| Plan hostingu | Basic B1 |
| Serwer PostgreSQL | `psql-vetbook-61698` |
| Baza używana przez aplikację w Azure | `postgres` |
| Sieć wirtualna | `vnet-vetbook` |
| Tożsamość procesu wdrożenia | `id-vetbook-github` |

### Podział sieci

Sieć `vnet-vetbook` ma zakres `10.0.0.0/16`.

| Warstwa | Podsieć | Zakres | NSG |
|---|---|---|---|
| Web | `snet-web` | `10.0.1.0/24` | `nsg-web` |
| App | `snet-app` | `10.0.2.0/24` | `nsg-app` |
| DB | `snet-db` | `10.0.3.0/24` | `nsg-db` |

Frontend korzysta z integracji VNet z `snet-web`. Backend korzysta z integracji VNet z `snet-app`.

PostgreSQL pracuje w trybie Private access w `snet-db`. Do rozwiązywania nazwy serwera używana jest prywatna strefa DNS:

```text
psql-vetbook-61698.private.postgres.database.azure.com
```

Podsieć `snet-web` przygotowano do korzystania z Service Endpoint `Microsoft.Web`.

Integracja VNet aplikacji App Service obsługuje jej połączenia wychodzące. Dostęp przychodzący do publicznego adresu API jest kontrolowany osobno przez App Service Access Restrictions.

## Struktura projektu

```text
.github/
  workflows/
    ci.yml
backend/
  src/
  sql/
    init.sql
  package.json
frontend/
  src/
    config/
      api.js
  public/
  server.mjs
  package.json
config/
docs/
terraform/
README.md
```

## REST API

| Metoda | Endpoint | Zastosowanie |
|---|---|---|
| GET | `/health` | Sprawdzenie działania procesu backendu |
| GET | `/api/appointments` | Pobranie listy wizyt |
| GET | `/api/appointments/:id` | Pobranie jednej wizyty |
| POST | `/api/appointments` | Dodanie wizyty |
| PATCH | `/api/appointments/:id` | Edycja lub rezerwacja wizyty |
| DELETE | `/api/appointments/:id` | Usunięcie wizyty |

Endpoint `/health` znajduje się na backendzie. Serwer frontendu przekazuje wyłącznie ścieżki zaczynające się od `/api/`.

Odpowiedź `/health` potwierdza działanie procesu API. Sama nie potwierdza połączenia z bazą danych.

Przykładowe dane nowej wizyty:

```json
{
  "date": "2026-12-10",
  "time": "10:00",
  "doctor": "lek. wet. Anna Kowalska",
  "service": "Badanie kontrolne",
  "available": true
}
```

## Konfiguracja

| Zmienna | Miejsce użycia | Znaczenie |
|---|---|---|
| `DATABASE_URL` | Backend | Dane połączenia z PostgreSQL |
| `PORT` | Backend | Port procesu API |
| `VITE_API_BASE_URL` | Budowanie frontendu | Bazowy adres żądań API |
| `API_ORIGIN` | Serwer frontendu | Adres backendu bez końcowej ścieżki `/api` |
| `PORT` | Serwer frontendu | Port serwera udostępniającego stronę |

W Azure frontend jest budowany z:

```env
VITE_API_BASE_URL=/api
```

Serwer frontendu korzysta z adresu backendu ustawionego w `API_ORIGIN`. Jeżeli zmienna nie jest ustawiona, używa adresu aplikacji Azure podanego w `server.mjs`.

Zmienne `VITE_*` są umieszczane w kodzie przeglądarki podczas budowania. Nie wolno przechowywać w nich haseł ani danych dostępowych do bazy.

## Uruchomienie lokalne

### Wymagania

- Node.js 22 w aktualnym wydaniu poprawkowym.
- npm.
- PostgreSQL i klient `psql`.
- Git.

### Przygotowanie bazy

W katalogu głównym projektu wykonaj:

```powershell
createdb -U postgres vetbook
psql -U postgres -d vetbook -f backend/sql/init.sql
```

Skrypt `init.sql` służy do inicjalizacji bazy. Przed ponownym uruchomieniem na bazie zawierającej dane należy sprawdzić jego zawartość.

### Uruchomienie backendu

W pierwszym terminalu:

```powershell
cd backend
npm ci
```

Utwórz `backend/.env`:

```env
PORT=3000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/vetbook
```

Zastąp `USER` i `PASSWORD` lokalnymi danymi dostępowymi.

Uruchom:

```powershell
npm run dev
```

API będzie dostępne pod adresem:

```text
http://localhost:3000
```

Test procesu backendu:

```text
http://localhost:3000/health
```

### Uruchomienie frontendu w trybie deweloperskim

W drugim terminalu, z katalogu głównego projektu:

```powershell
cd frontend
npm ci
$env:VITE_API_BASE_URL="http://localhost:3000/api"
npm run dev
```

Otwórz adres wyświetlony przez Vite w terminalu.

W tym trybie przeglądarka wywołuje lokalny backend bezpośrednio.

### Uruchomienie frontendu z przekazywaniem żądań

Przy działającym backendzie wykonaj w folderze `frontend`:

```powershell
$env:VITE_API_BASE_URL="/api"
npm run build
Copy-Item server.mjs dist/server.mjs
$env:API_ORIGIN="http://localhost:3000"
$env:PORT="8080"
node dist/server.mjs
```

Otwórz:

```text
http://localhost:8080
```

W tym wariancie przeglądarka wywołuje `/api/...` na porcie 8080, a serwer frontendu przekazuje żądania do backendu na porcie 3000.

## CI/CD

Workflow znajduje się w:

```text
.github/workflows/ci.yml
```

Proces obejmuje:

1. Skanowanie sekretów przez Gitleaks.
2. Skanowanie podatności przez Trivy.
3. Instalację zależności i budowanie frontendu.
4. Sprawdzenie składni serwera frontendu i plików backendu.
5. Test odpowiedzi backendu na `/health` i nieistniejącą ścieżkę.
6. Wdrożenie backendu i frontendu po zmianach na `main`.

Testy HTTP w CI nie sprawdzają pełnego działania operacji na produkcyjnej bazie danych. Pobieranie i zapis wizyt są sprawdzane osobno po wdrożeniu.

### Logowanie do Azure

GitHub Actions korzysta z OIDC i tożsamości:

```text
id-vetbook-github
```

W repozytorium skonfigurowano sekrety:

```text
AZURE_CLIENT_ID
AZURE_TENANT_ID
AZURE_SUBSCRIPTION_ID
```

Tożsamości przypisano rolę Website Contributor w grupie zasobów projektu.

### Wdrożenie backendu

Publikowany katalog:

```text
backend/
```

Polecenie uruchomienia:

```text
node src/server.js
```

### Wdrożenie frontendu

Publikowany katalog:

```text
frontend/dist/
```

Podczas budowania plik `server.mjs` jest kopiowany do `dist`.

Polecenie uruchomienia:

```text
node /home/site/wwwroot/server.mjs
```
