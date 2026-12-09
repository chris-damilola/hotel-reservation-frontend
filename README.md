# Stayora frontend

A React frontend for the Hotel Reservation API. It supports public hotel discovery, customer reservations and account tools, manager property operations, and admin user and analytics views.

## Run locally

1. Start the backend API (by default at `http://localhost:5000`).
2. From this directory, install dependencies and start Vite:

   ```sh
   npm install
   Copy-Item .env.example .env
   npm run dev
   ```

3. If the API uses a different address, set `VITE_API_URL` in `.env` to its `/api` URL. For example, `VITE_API_URL=http://localhost:5000/api`.
4. Configure the backend `PAYMENT_CALLBACK_URL` to the frontend origin (for local development, `http://localhost:5173/`) so Paystack returns to the payment verification flow.

The application expects the API's normal JSON response envelope and authenticates using the bearer token returned by `/api/auth/login`. Tokens are stored in browser local storage and cleared when the API rejects the session.

## Feature coverage

- **Public:** hotel search by name/description and city, hotel details, rooms, amenity and image galleries, guest reviews and rating summaries.
- **Customers:** customer registration and sign-in, availability and price checks, booking creation, Paystack card/bank-transfer checkout and verification, bookings and payment history, booking cancellation, profile editing, password change, and reviews for completed bookings.
- **Managers:** property and room create/read/update/delete, image uploads, booking lists and status filters, booking rejection/completion, and the manager dashboard.
- **Administrators:** system dashboard and analytics, hotels/rooms/bookings management, and user search, role assignment, and deletion.
- **Service:** API and database health is available from the backend at `/api/health`.

The Paystack webhook is server-to-server and is intentionally not called from the browser. The backend accepts hotel and room image uploads as multipart `images` fields (JPEG, PNG, or WEBP; up to five images, 5 MB each). Existing images are retained when appending new images because the API does not expose an image-removal operation.
