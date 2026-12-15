import { DiyGuidePage, diyMetadata } from '../diy-page';

export const metadata = diyMetadata('dns-check');

/** /guides/https/dns-check: a static route under the HTTPS guide. */
export default function HttpsDnsCheckPage() {
  return <DiyGuidePage slug="dns-check" />;
}
