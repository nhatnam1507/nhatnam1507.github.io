// Presents the printable CV: the print toolbar and the A4 sheet.
import type { CvView } from '@/usecases/view-cv';
import { CvSheet } from './CvSheet';
import { CvToolbar } from './CvToolbar';

export function presentCv({ profile }: CvView) {
  return (
    <>
      <CvToolbar />
      <CvSheet profile={profile} />
    </>
  );
}
