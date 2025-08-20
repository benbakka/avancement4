'use client';

import { Layout } from '@/components/layout/layout';
import { VillaPaymentsManager } from '@/components/payments/villa-payments-manager';

export default function PaymentsPage() {
  return (
    <Layout>
      <VillaPaymentsManager />
    </Layout>
  );
}