/**
 * Security Rules Verification Suite — Dirty Dozen Invariant Catalog
 * Documents the 12 adversarial payloads that firestore.rules must reject with PERMISSION_DENIED.
 */

export interface AdversarialRuleCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialRuleCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Garment Create',
    operation: 'create',
    path: '/garments/g-shadow-1',
    auth: { uid: 'admin-1', email: 'luismiguelgarciadelasmorenas@gmail.com', email_verified: true },
    payload: { sku: 'VB-999', name: 'Vestido', slug: 'vestido', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof on Store Config',
    operation: 'update',
    path: '/store/main',
    auth: { uid: 'spoof-1', email: 'luismiguelgarciadelasmorenas@gmail.com', email_verified: false },
    payload: { appearance: { brandName: 'Hacked' }, seo: { siteTitle: 'Hacked' } },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Public Draft Garment Scrape',
    operation: 'get',
    path: '/garments/g-draft-secret',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Non-Admin Garment Price Tampering',
    operation: 'update',
    path: '/garments/g-vestido-noche-azul',
    auth: { uid: 'shopper-1', email: 'shopper@example.com', email_verified: true },
    payload: { price: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-User Order PII Read',
    operation: 'get',
    path: '/orders/ord-user-a',
    auth: { uid: 'user-b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Order Identity Spoofing',
    operation: 'create',
    path: '/orders/ord-spoof',
    auth: { uid: 'user-b', email: 'b@example.com', email_verified: true },
    payload: { userId: 'user-a', customerName: 'Fake', status: 'new' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery on Order',
    operation: 'create',
    path: '/orders/ord-time-forge',
    auth: { uid: 'user-b', email: 'b@example.com', email_verified: true },
    payload: { userId: 'user-b', createdAt: '2020-01-01T00:00:00.000Z', status: 'new' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Order Terminal State Bypass',
    operation: 'update',
    path: '/orders/ord-completed',
    auth: { uid: 'user-a', email: 'a@example.com', email_verified: true },
    payload: { status: 'cancelled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'ID Poisoning Attack on Garment ID',
    operation: 'create',
    path: '/garments/' + 'a'.repeat(180),
    auth: { uid: 'admin-1', email: 'luismiguelgarciadelasmorenas@gmail.com', email_verified: true },
    payload: { sku: 'VB-1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Media Bucket List Scraping',
    operation: 'list',
    path: '/media',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized / Invalid MIME Media Upload',
    operation: 'create',
    path: '/media/m-abuse',
    auth: { uid: 'admin-1', email: 'luismiguelgarciadelasmorenas@gmail.com', email_verified: true },
    payload: { mimeType: 'video/mp4', dataUrl: 'x'.repeat(500000), alt: 'abuse' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-Assigned Admin Privilege Escalation',
    operation: 'create',
    path: '/admins/user-b',
    auth: { uid: 'user-b', email: 'b@example.com', email_verified: true },
    payload: { email: 'b@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
