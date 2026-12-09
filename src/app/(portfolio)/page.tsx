// Controller: runs the portfolio use case with the CV gateway and the page presenter.
import { loadProfile } from '@/gateways/load-profile';
import { presentPortfolio } from '@/presenters/portfolio/present-portfolio';
import { viewPortfolio } from '@/usecases/view-portfolio';

export default function PortfolioPage() {
  // The site is a static export, so `now` is build time; the weekly deploy keeps it fresh.
  return viewPortfolio({ loadProfile, present: presentPortfolio }, new Date());
}
