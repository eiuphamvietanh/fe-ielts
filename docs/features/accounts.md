# Accounts and landing page

Code: `src/features/home`, `auth`, `profile`.

- **Landing page:** open to everyone. The header is clear over the picture and solid on other pages.
- **Register:** logs the new user in afterwards, because the backend does not.
- **Login:** a failed login says "Wrong login or password, or this account is not active". The backend gives
  the same 401 for a banned account.
- **Returning:** after login the user goes back to the page in `?next=`. Only paths inside the site are
  accepted.
- **Logout:** goes to the landing page and clears all loaded data.
- **Profile:** saving replaces everything, so every field is always sent, with `null` for empty ones. The
  backend calls the target band error `targetBandValid`.
