import { OtherCaGuidePage, otherCaMetadata } from '../../diy-page';

export const metadata = otherCaMetadata('google');

/** /guides/https/other-cas/google: a static route under the other-CA guide. */
export default function HttpsOtherCaGooglePage() {
  return <OtherCaGuidePage slug="google" />;
}
