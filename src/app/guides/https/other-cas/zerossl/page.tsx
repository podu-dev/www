import { OtherCaGuidePage, otherCaMetadata } from '../../diy-page';

export const metadata = otherCaMetadata('zerossl');

/** /guides/https/other-cas/zerossl: a static route under the other-CA guide. */
export default function HttpsOtherCaZerosslPage() {
  return <OtherCaGuidePage slug="zerossl" />;
}
