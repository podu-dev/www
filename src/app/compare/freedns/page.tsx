import { CompareDetail, compareMetadata } from '../compare-detail';
import { compareService } from '../compare-data';

const SERVICE = compareService('freedns');

export const metadata = compareMetadata(SERVICE);

/** /compare/freedns: Podu and FreeDNS in depth. */
export default function CompareFreeDnsPage() {
  return <CompareDetail service={SERVICE} />;
}
