import { profile } from '@/gateways/profile-data';
import { CvSheet } from '@/presenters/cv/CvSheet';
import { CvToolbar } from '@/presenters/cv/CvToolbar';

export default function CvPage() {
  return (
    <>
      <CvToolbar />
      <CvSheet profile={profile} />
    </>
  );
}
