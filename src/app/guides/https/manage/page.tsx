import { DiyGuidePage, diyMetadata } from '../diy-page';

export const metadata = diyMetadata('manage');

/** /guides/https/manage: a static route under the HTTPS guide. */
export default function HttpsManagePage() {
  return <DiyGuidePage slug="manage" />;
}
