import { DiyGuidePage, diyMetadata } from '../diy-page';

export const metadata = diyMetadata('trouble');

/** /guides/https/trouble: a static route under the HTTPS guide. */
export default function HttpsTroublePage() {
  return <DiyGuidePage slug="trouble" />;
}
