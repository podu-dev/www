import { PolicyPage } from '@/components/policy-page';
import { policyBySlug } from '@/content';
import { pageMetadata } from '@/lib/seo';

const policy = policyBySlug('terms');

export const metadata = pageMetadata({ path: policy.path, ...policy.page });

export default function TermsPage() {
  return <PolicyPage policy={policy} />;
}
