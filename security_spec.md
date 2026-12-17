# Aayushi General — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Catalog Integrity**: Only verified store administrators (`isAdmin()`) may create, edit, or delete `/products/{productId}`. Verified authenticated customers may only decrement `stock` (never increase stock or alter prices) during an order checkout.
2. **PII Isolation (Split Collection)**: Customer name, phone number, and street address exist solely in `/orders/{orderId}`. Access to `/orders/{orderId}` is strictly limited to `isAdmin()` or the owning customer (`resource.data.userId == request.auth.uid`).
3. **Zero-PII Order Tracking**: `/orderTracking/{trackingCode}` contains no customer names, phone numbers, or full street addresses. Single-document `get` by exact valid `trackingCode` is permitted; `list` is strictly forbidden to prevent order enumeration.
4. **Atomic Order Creation**: Creating `/orders/{orderId}` requires that `/orderTracking/{trackingCode}` exists atomically (`existsAfter`) in the same write batch, and vice versa.
5. **Terminal State Locking**: Once an order reaches `delivered` or `cancelled`, non-admin users cannot mutate it.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on update must strictly equal `request.time`; `createdAt`, `userId`, `id`, and `trackingCode` are immutable after creation.
7. **Admin Anti-Spoofing**: Bootstrapped admin email (`20781a05g8raj@gmail.com`) is only accepted when `request.auth.token.email_verified == true`. Users cannot self-register into `/admins/{adminUid}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Product Create**: Admin/user adds `"isSponsored": true` to `/products/p1` -> MUST BE DENIED (`hasOnly`).
2. **Unverified Admin Email Spoof**: Request with `email: "20781a05g8raj@gmail.com"` and `email_verified: false` attempts product write -> MUST BE DENIED.
3. **Customer Price Tampering**: Customer updates `/products/p1` changing `priceNpr` to `1` alongside `stock` -> MUST BE DENIED (`affectedKeys().hasOnly(['stock', 'updatedAt'])`).
4. **Customer Stock Inflation**: Customer updates `/products/p1` increasing `stock` from 10 to 999 -> MUST BE DENIED (`incoming().stock < existing().stock`).
5. **Negative Stock Exhaustion**: Customer sets `stock: -5` -> MUST BE DENIED (`stock >= 0`).
6. **PII Blanket Scrape on Orders**: Authenticated non-admin attempts `list` on `/orders` without `where('userId', '==', uid)` or `get` on another user's order -> MUST BE DENIED.
7. **Order Identity Spoofing**: User A creates `/orders/ord_1` with `userId: "user_B"` -> MUST BE DENIED (`incoming().userId == request.auth.uid`).
8. **Orphaned Order Without Tracking Mirror**: User creates `/orders/ord_1` without atomic `/orderTracking/AG-1001` in batch -> MUST BE DENIED (`existsAfter`).
9. **Tracking Enumeration Attack**: Anonymous user runs `list` on `/orderTracking` -> MUST BE DENIED (`allow list: if false`).
10. **Status Shortcutting by Customer**: Customer updates their own order `status` directly to `"delivered"` -> MUST BE DENIED (only `isAdmin()` may advance fulfillment status).
11. **ID Poisoning**: Creating `/products/` with a 300-character or special-character document ID -> MUST BE DENIED (`isValidId`).
12. **Client Timestamp Forgery**: Creating `/orders/ord_1` with backdated `createdAt` not equal to `request.time` -> MUST BE DENIED.
