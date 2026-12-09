// Controller: runs the CV use case with the CV gateway and the A4 sheet presenter.
import { loadProfile } from '@/gateways/load-profile';
import { presentCv } from '@/presenters/cv/present-cv';
import { viewCv } from '@/usecases/view-cv';

export default function CvPage() {
  return viewCv({ loadProfile, present: presentCv });
}
