import { PolicyPage } from '@/components/policy-page';
import { policyBySlug } from '@/content';
import { pageMetadata } from '@/lib/seo';

const policy = policyBySlug('security');

export const metadata = pageMetadata({ path: policy.path, ...policy.page });

export default function SecurityPage() {
  return <PolicyPage policy={policy} />;
}
