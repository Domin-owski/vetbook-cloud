# VetBook Cloud v1.0.0-rc1

Kandydat do wydania po zamrożeniu zakresu funkcjonalnego. To wydanie obejmuje stabilizację istniejących funkcji.

## Poprawki

* Sprawdzanie rzeczywistych dat i poprawnych godzin w REST API.
* Walidacja nazw po usunięciu skrajnych spacji i ograniczenie długości do 120 znaków.
* Blokada równoległych operacji oraz edycji formularza w trakcie zapisu.
* Czytelne komunikaty przy braku internetu, błędzie serwera, nieprawidłowej odpowiedzi i przekroczeniu czasu oczekiwania.
* Zachowanie formularza po nieudanym zapisie i możliwość ponownego odczytu listy.
* Zawijanie długich nazw wizyt na małych ekranach.

## Weryfikacja

Dodano testy walidatora API i testy UI z kontrolowanymi warunkami sieciowymi. Zestaw API i E2E z bloku 11 pozostaje częścią weryfikacji po wdrożeniu. Przed publikacją tego opisu należy potwierdzić zielony CI i testy produkcyjne dla wskazanego tagu.

## Znane ograniczenia

* Aplikacja wymaga dostępu do internetu. Nie obsługuje zapisu offline.
* Po przekroczeniu czasu oczekiwania zapis mógł już dotrzeć do serwera. Należy odświeżyć listę przed ponowieniem zapisu.
* Testy stabilizacji symulują HTTP 500 i warunki sieciowe; nie zatrzymują bazy w Azure.
* Wdrożenie demonstracyjne nie zapewnia uwierzytelniania użytkowników ani kontroli ról dla operacji na wizytach.

## Środowisko

https://vetbook-web-61698-bwaaeyeug6azdkd0.norwayeast-01.azurewebsites.net
