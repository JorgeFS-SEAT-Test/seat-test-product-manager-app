# Product Manager (Spring Boot + Vanilla JS)

Small full-stack web app to manage products with:
- Java Spring Boot REST API
- HTML/Sass/Vanilla JavaScript frontend
- In-memory data (no database)

## Requirements
- Java 11+
- Maven 3.9+

## Run
```bash
mvn spring-boot:run
```

Open: `http://localhost:8080`

## REST API
- `GET /api/products` -> list products
- `POST /api/products` -> create product
- `DELETE /api/products/{id}` -> delete product

### Product model
```json
{
  "id": 1,
  "name": "Laptop",
  "price": 1299.00,
  "category": "Electronics"
}
```

### POST validation
Required body fields:
- `name` (non-empty)
- `price` (number > 0)
- `category` (non-empty)

Validation and not-found errors return structured JSON with status and message.

## Frontend features
- Product list fetched with `fetch`
- Delete product button
- Create product form
- Add random product button
- Client-side filtering by name/category
- BEM naming on UI classes
- Sass source file at `src/main/resources/static/styles.scss`
- Compiled stylesheet at `src/main/resources/static/styles.css`
- Responsive layouts (mobile-first):
  - `< 640px`: single-column
  - `640px - 1023px`: two-column list
  - `>= 1024px`: desktop split layout with three-column list

## Sass compile (optional when editing styles)
```bash
sass src/main/resources/static/styles.scss src/main/resources/static/styles.css --style=expanded --no-source-map
```

## Project structure
- `src/main/java/com/seattest/products/controller` -> REST controller
- `src/main/java/com/seattest/products/service` -> business logic / in-memory store
- `src/main/java/com/seattest/products/model` -> product model
- `src/main/java/com/seattest/products/dto` -> request DTO + validation
- `src/main/java/com/seattest/products/exception` -> error handling
- `src/main/resources/static` -> HTML/Sass/JS frontend (plus compiled CSS)
