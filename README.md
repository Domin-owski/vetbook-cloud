# VetBook Cloud

VetBook Cloud to aplikacja do przeglądania i rezerwowania wizyt weterynaryjnych. Użytkownik może wybrać dzień w kalendarzu, sprawdzić wolne terminy oraz zarezerwować wizytę. Aplikacja umożliwia również dodawanie, edytowanie i usuwanie terminów.

Repozytorium projektu: [github.com/Domin-owski/vetbook-cloud](https://github.com/Domin-owski/vetbook-cloud)

Aplikacja: [VetBook Cloud](https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net/)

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

![Architektura VetBook Cloud w Azure](docs/architecture-3tier.svg)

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

| Metoda | Endpoint | Opis |
|---|---|---|
| GET | `/health` | Sprawdzenie API i połączenia z PostgreSQL |
| GET | `/api/appointments` | Pobranie wszystkich wizyt |
| GET | `/api/appointments/:id` | Pobranie jednej wizyty |
| POST | `/api/appointments` | Dodanie nowej wizyty |
| PATCH | `/api/appointments/:id` | Aktualizacja lub rezerwacja wizyty |
| DELETE | `/api/appointments/:id` | Usunięcie wizyty |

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

Odpowiedź zawiera także `checkedAt` i `durationMs`.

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

### Baza danych

Utwórz bazę danych o nazwie `vetbook`, a następnie wykonaj skrypt:

```powershell
psql -U postgres -d vetbook -f backend/sql/init.sql
```

Skrypt tworzy tabelę `appointments` i dodaje przykładowe terminy.

### Backend

Przejdź do katalogu backendu:

```powershell
cd backend
npm ci
```

Utwórz plik `.env` na podstawie `.env.example`:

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

## Wdrożenie i CI/CD

Workflow znajduje się w `.github/workflows/ci.yml`.

Proces obejmuje:

1. Skanowanie sekretów przy użyciu Gitleaks.
2. Skanowanie podatności przy użyciu Trivy.
3. Budowanie frontendu i sprawdzanie składni backendu.
4. Testy HTTP z tymczasową bazą PostgreSQL.
5. Wdrożenie backendu i frontendu do Azure po zmianach w gałęzi `main`.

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
- nazwę usługi o długości co najmniej trzech znaków.

API dodatkowo waliduje otrzymane dane i zwraca odpowiednie kody błędów, między innymi `400` oraz `404`. Frontend pokazuje komunikaty o ładowaniu, błędach połączenia i prawidłowym wykonaniu operacji.

Błędy wewnętrzne API zwracają HTTP 500 bez ujawniania szczegółów połączenia z bazą. Błąd komunikacji serwera frontendu z API zwraca HTTP 502.

## Bezpieczeństwo konfiguracji

Dane dostępowe są przekazywane przez zmienne środowiskowe. Pliki `.env` nie są zapisywane w repozytorium. Repozytorium zawiera wyłącznie pliki `.env.example` bez prawdziwych haseł.

Frontend jest dostępny przez HTTPS, a żądania HTTP są przekierowywane do HTTPS.

Baza PostgreSQL korzysta z dostępu prywatnego. Ograniczenia wejścia do API są realizowane przez App Service Access Restrictions.

Logi żądań backendu nie zapisują treści formularzy, nagłówków autoryzacji ani wartości `DATABASE_URL`.

## Autor

Dominik Janowski  
Numer albumu: 61698  
