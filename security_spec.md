# Security Specification — Vera Boutique Cloud Store (Firestore)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied for all reads and writes.
2. **Store Config Singleton (`/store/main`)**: Only document ID `main` is accessible. Public shoppers can `get` `/store/main` (no `list`), while only verified store admins can create or update it with a server timestamp (`request.time`).
3. **Catalog Visibility (`/garments/{garmentId}`)**: Unauthenticated visitors may only `get` or `list` garments with `status == 'published'`. Draft garments (`status == 'draft'`) and all mutations are restricted strictly to verified admins. `allow list` never performs `get()` or `exists()`.
4. **Cloud Media Isolation (`/media/{mediaId}`)**: Compressed images are capped strictly at `<= 450000` characters, restricted to `image/jpeg | image/webp | image/png`, publicly readable ONLY via direct `get` (no `list` scraping), and writable only by verified admins.
5. **Order PII Isolation (`/orders/{orderId}`)**: Orders contain PII (`customerName`, `customerEmail`, `customerPhone`, `shippingAddress`, `shippingCity`). Only verified authenticated users may create an order whose `userId == request.auth.uid`, `status == 'new'`, and `createdAt == request.time`. Only the order owner (`existing().userId == request.auth.uid`) or verified admin can read an order. Terminal statuses (`completed`, `cancelled`) cannot be modified by non-admins.
6. **Privilege Escalation Guard (`/admins/{adminUid}`)**: Only the verified bootstrapped store owner (`luismiguelgarciadelasmorenas@gmail.com`) may grant or revoke admin documents.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Garment Create**: Admin creates `/garments/g-1` with an undeclared ghost field `isVerified: true`.
2. **Unverified Admin Email Spoof**: Attacker token has `email: 'luismiguelgarciadelasmorenas@gmail.com'` with `email_verified: false` attempting to update `/store/main`.
3. **Public Draft Garment Scrape**: Unauthenticated user queries `/garments` without `where('status', '==', 'published')` or fetches a `status: 'draft'` document.
4. **Non-Admin Garment Price Tampering**: Signed-in customer attempts to update `price` on `/garments/g-1` to `1`.
5. **Cross-User Order PII Read**: Signed-in user `uid-B` attempts `get` on `/orders/ord-1` belonging to `uid-A`.
6. **Order Identity Spoofing**: Signed-in user `uid-B` creates `/orders/ord-2` with `userId: 'uid-A'`.
7. **Client Timestamp Forgery**: Signed-in user creates `/orders/ord-3` with a forged past `createdAt` timestamp instead of `request.time`.
8. **Order Terminal State Bypass**: Order owner attempts to update an order after `status == 'completed'`.
9. **ID Poisoning Attack**: Attempt to create `/garments/../../admins/evil` or a 200-character document ID.
10. **Media Bucket Scraping**: Unauthenticated user attempts `list` on `/media`.
11. **Oversized Media DoS / Denial of Wallet**: Admin attempts to store a `dataUrl` > 450,000 chars or invalid `mimeType: 'video/mp4'` in `/media/m-1`.
12. **Self-Assigned Admin Escalation**: Regular verified user attempts to create `/admins/{theirUid}` with `role: 'admin'`.
