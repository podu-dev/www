import { OtherCaGuidePage, otherCaMetadata } from '../diy-page';

export const metadata = otherCaMetadata('other-cas');

/** /guides/https/other-cas: a static route under the HTTPS guide. */
export default function HttpsOtherCasPage() {
  return <OtherCaGuidePage slug="other-cas" />;
}
