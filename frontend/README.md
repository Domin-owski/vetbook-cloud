# Frontend VetBook Cloud

React i Vite obsługują kalendarz oraz formularz wizyt. Konfiguracja klienta korzysta z VITE_API_BASE_URL. Skopiuj .env.example do .env przed lokalnym uruchomieniem.

Pełna instrukcja i wymagania: [README projektu](../README.md#uruchomienie-lokalne).

* npm ci: instalacja zależności z lockfile.
* npm run dev: lokalny serwer Vite, domyślnie port 5173.
* npm run build: kompilacja do dist.
* npm run lint: analiza kodu.

W Azure zbudowane pliki obsługuje server.mjs, kopiowany przez CI do dist. Serwer przekazuje /api/* i /health do API_ORIGIN. Sekrety bazy nie mogą znajdować się w zmiennych VITE_, ponieważ ich wartości trafiają do przeglądarki.
