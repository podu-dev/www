import { DiyGuidePage, diyMetadata } from '../diy-page';

export const metadata = diyMetadata('web-check');

/** /guides/https/web-check: a static route under the HTTPS guide. */
export default function HttpsWebCheckPage() {
  return <DiyGuidePage slug="web-check" />;
}
