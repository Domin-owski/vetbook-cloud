# Backend VetBook Cloud

REST API Node.js i Express z PostgreSQL. Schemat i dane startowe znajdują się w sql/init.sql. Walidacja JSON korzysta z Zod, a zapytania do bazy mają parametry przekazywane oddzielnie od SQL.

Instrukcja uruchomienia, tabela endpointów i ograniczenia: [README projektu](../README.md).

W katalogu backend skopiuj .env.example do .env, uzupełnij DATABASE_URL, wykonaj npm ci, a następnie npm run dev. PORT domyślnie wynosi 3000. Polecenie produkcyjne: npm start.

Testy walidatora z głównego katalogu: node --test backend/src/validators/appointmentValidator.test.js.
