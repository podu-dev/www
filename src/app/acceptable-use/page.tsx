import { PolicyPage } from '@/components/policy-page';
import { policyBySlug } from '@/content';
import { pageMetadata } from '@/lib/seo';

const policy = policyBySlug('acceptable-use');

export const metadata = pageMetadata({ path: policy.path, ...policy.page });

export default function AcceptableUsePage() {
  return <PolicyPage policy={policy} />;
}
