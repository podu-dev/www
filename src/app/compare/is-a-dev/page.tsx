import { CompareDetail, compareMetadata } from '../compare-detail';
import { compareService } from '../compare-data';

const SERVICE = compareService('is-a-dev');

export const metadata = compareMetadata(SERVICE);

/** /compare/is-a-dev: Podu and is-a.dev in depth. */
export default function CompareIsADevPage() {
  return <CompareDetail service={SERVICE} />;
}
