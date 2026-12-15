import { CompareDetail, compareMetadata } from '../compare-detail';
import { compareService } from '../compare-data';

const SERVICE = compareService('duckdns');

export const metadata = compareMetadata(SERVICE);

/** /compare/duckdns: Podu and DuckDNS in depth. */
export default function CompareDuckDnsPage() {
  return <CompareDetail service={SERVICE} />;
}
