# Architektura VetBook Cloud

Aktualny diagram Mermaid jest osadzony bezpośrednio w [README](../README.md#architektura). Pliki architecture-3tier.svg i architecture-3tier.png zachowano jako historyczne materiały z wcześniejszego etapu projektu. Nie opisują w pełni obecnego modelu Azure App Service.

## Przepływ żądania

1. Przeglądarka pobiera aplikację React przez HTTPS z vetbook-web-61698.
2. Serwer frontend/server.mjs obsługuje pliki statyczne i przekazuje /api/* oraz /health do backendu przez HTTPS.
3. App Service Access Restrictions ograniczają bezpośredni dostęp do vetbook-api-61698. Integracja VNet nie jest prywatnym punktem wejścia do API.
4. Backend korzysta z integracji snet-app i łączy się z prywatnym PostgreSQL Flexible Server w snet-db przez TCP 5432. Nazwa bazy jest rozwiązywana przez prywatny DNS.
5. Logi obu aplikacji i bazy trafiają do law-vetbook-61698.

## Zasoby

| Element | Nazwa / zakres |
|---|---|
| Grupa zasobów | rg-vetbook-cloud |
| Region | Norway East |
| Sieć | vnet-vetbook, 10.0.0.0/16 |
| Integracja frontendu | snet-web, 10.0.1.0/24 |
| Integracja backendu | snet-app, 10.0.2.0/24 |
| Baza PostgreSQL | psql-vetbook-61698, snet-db, 10.0.3.0/24 |
| Plan App Service | ASP-rgvetbookcloud-9dc0, wspólny dla obu aplikacji |
| Log Analytics | law-vetbook-61698 |

## Granice bezpieczeństwa

PostgreSQL korzysta z prywatnego dostępu. NSG kontroluje ruch podsieciowy, a Access Restrictions kontrolują dostęp przychodzący App Service. Publiczne proxy frontendu udostępnia operacje API bez logowania użytkownika. Nie należy utożsamiać ograniczeń sieciowych z autoryzacją aplikacyjną.

Port 3000 dotyczy procesu backendu i lokalnego uruchomienia; publiczne wywołanie App Service używa HTTPS 443. Nie zakładamy, że aplikacje PaaS działają jak maszyny wirtualne umieszczone wewnątrz podsieci.

## Wdrożenie

GitHub Actions wykonuje skany i testy, następnie wdraża obie aplikacje po zmianie main. Dostęp do Azure wykorzystuje OIDC. Po wdrożeniu wykonywane są testy API i E2E. Terraform zawiera część konfiguracji infrastruktury; ustawienia ręczne w portalu wymagają oddzielnej weryfikacji przy odtwarzaniu środowiska.
